from django.db import IntegrityError, transaction
from django.conf import settings
import json
import threading
from django.utils import timezone
from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
import requests
from django.utils.dateparse import parse_datetime

from .models import (
    Farm,
    Sector,
    PlantPhoto,
    Map,
    FarmLog,
    FarmSetting,
    PatrolSession,
)
from .serializers import (
    FarmCreateSerializer,
    FarmDetailSerializer,
    SectorSerializer,
    SectorJsonUrlSerializer,
    PlantPhotoSerializer,
    FarmLogSerializer,
    MapSerializer,
    FarmSettingSerializer,
)

def _is_staff(user):
    return bool(getattr(user, "is_staff", False) or getattr(user, "is_superuser", False))

def _forbidden(request, owner_id):
    return not (request.user.id == owner_id or _is_staff(request.user))


def _info_text_from_level(level):
    try:
        val = float(level)
    except Exception:
        return ""
    score = val / 100.0
    if score <= 0:
        return "Normal"
    if score <= 0.10:
        return "Initial"
    if score <= 0.30:
        return "Progressing"
    if score <= 0.50:
        return "Serious"
    return "Critical"


class FarmCreateView(APIView):
    """
    POST /api/farms
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.is_staff or request.user.is_superuser:
            farms = Farm.objects.all().order_by("id")
        else:
            farms = Farm.objects.filter(user=request.user).order_by("id")
        serializer = FarmDetailSerializer(farms, many=True, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = FarmCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        farm = serializer.save(user=request.user)
        return Response(
            {"message": "Success", "farmId": farm.id},
            status=status.HTTP_201_CREATED
        )


class FarmDetailView(APIView):
    """
    GET    /api/farms/{farm_id}
    DELETE /api/farms/{farm_id}
    """
    permission_classes = [IsAuthenticated]

    def get_object(self, farm_id):
        try:
            return Farm.objects.get(id=farm_id)
        except Farm.DoesNotExist:
            return None

    def get(self, request, farm_id):
        farm = self.get_object(farm_id)
        if farm is None:
            return Response({"error": "Farm not found"}, status=status.HTTP_404_NOT_FOUND)

        if _forbidden(request, farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        data = FarmDetailSerializer(farm, context={"request": request}).data
        return Response(data, status=status.HTTP_200_OK)

    def delete(self, request, farm_id):
        farm = self.get_object(farm_id)
        if farm is None:
            return Response({"error": "Farm not found"}, status=status.HTTP_404_NOT_FOUND)

        if _forbidden(request, farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        farm.delete()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)

    def patch(self, request, farm_id):
        farm = self.get_object(farm_id)
        if farm is None:
            return Response({"error": "Farm not found"}, status=status.HTTP_404_NOT_FOUND)
        if _forbidden(request, farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        serializer = FarmCreateSerializer(farm, data=request.data, partial=True)
        if not serializer.is_valid():
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        serializer.save()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class FarmSettingView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_farm(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        if _forbidden(request, farm.user_id):
            return None
        return farm

    def get(self, request, farm_id):
        farm = self._get_farm(request, farm_id)
        if farm is None:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        setting, _ = FarmSetting.objects.get_or_create(farm=farm)
        serializer = FarmSettingSerializer(setting)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request, farm_id):
        farm = self._get_farm(request, farm_id)
        if farm is None:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        setting, _ = FarmSetting.objects.get_or_create(farm=farm)
        serializer = FarmSettingSerializer(setting, data=request.data, partial=True)
        if not serializer.is_valid():
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        serializer.save()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


def _normalize_status_name(name: str) -> str:
    return (name or "").strip().lower().replace("-", "_")


class FarmStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_farm(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        if _forbidden(request, farm.user_id):
            return None
        return farm

    def get(self, request, farm_id, status_name):
        farm = self._get_farm(request, farm_id)
        if farm is None:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        name = _normalize_status_name(status_name)
        field_map = {
            "total_temperature": "total_temperature",
            "total_humidity": "total_humidity",
            "illumination": "illumination",
            "ph": "pH",
            "npk": "NPK",
            "severity": "severity",
            "row": "row",
            "column": "column",
            "floors": "floors",
        }
        field = field_map.get(name)
        if field is None:
            return Response({"error": "Invalid status_name"}, status=status.HTTP_400_BAD_REQUEST)
        return Response(
            {"farmId": farm.id, "statusName": name, "value": getattr(farm, field)},
            status=status.HTTP_200_OK,
        )

    def post(self, request, farm_id, status_name):
        farm = self._get_farm(request, farm_id)
        if farm is None:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        name = _normalize_status_name(status_name)
        field_map = {
            "total_temperature": "total_temperature",
            "total_humidity": "total_humidity",
            "illumination": "illumination",
            "ph": "pH",
            "npk": "NPK",
            "severity": "severity",
            "row": "row",
            "column": "column",
            "floors": "floors",
        }
        field = field_map.get(name)
        if field is None:
            return Response({"error": "Invalid status_name"}, status=status.HTTP_400_BAD_REQUEST)
        value = (request.data or {}).get("value", None)
        if value is None:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        setattr(farm, field, value)
        farm.save(update_fields=[field])
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class FarmRefreshAvgView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        if _forbidden(request, farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        sectors = list(farm.sectors.all())
        if sectors:
            farm.total_temperature = sum(s.air_temperature for s in sectors) / len(sectors)
            farm.total_humidity = sum(s.air_humidity for s in sectors) / len(sectors)
            farm.illumination = sum(s.illumination for s in sectors) / len(sectors)
            farm.severity = sum(s.severity for s in sectors) / len(sectors)
            n_vals = []
            p_vals = []
            k_vals = []
            for s in sectors:
                npk = s.soil_npk or {}
                n = npk.get("N", npk.get("n"))
                p = npk.get("P", npk.get("p"))
                k = npk.get("K", npk.get("k"))
                if isinstance(n, (int, float)):
                    n_vals.append(n)
                if isinstance(p, (int, float)):
                    p_vals.append(p)
                if isinstance(k, (int, float)):
                    k_vals.append(k)
            farm.NPK = {
                "N": round(sum(n_vals) / len(n_vals), 1) if n_vals else 0,
                "P": round(sum(p_vals) / len(p_vals), 1) if p_vals else 0,
                "K": round(sum(k_vals) / len(k_vals), 1) if k_vals else 0,
            }
        else:
            farm.total_temperature = 0
            farm.total_humidity = 0
            farm.illumination = 0
            farm.NPK = {"N": 0, "P": 0, "K": 0}
        farm.save(update_fields=["total_temperature", "total_humidity", "illumination", "NPK", "severity"])

        return Response(
            {
                "message": "Success",
                "farmId": farm.id,
                "updated": {
                    "totalTemperature": farm.total_temperature,
                    "totalHumidity": farm.total_humidity,
                    "illumination": farm.illumination,
                    "NPK": farm.NPK,
                    "severity": farm.severity,
                },
            },
            status=status.HTTP_200_OK,
        )


class FarmSectorsView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_farm(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        if _forbidden(request, farm.user_id):
            return None
        return farm

    def get(self, request, farm_id):
        farm = self._get_farm(request, farm_id)
        if farm is None:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        serializer = SectorSerializer(farm.sectors.all().order_by("id"), many=True)
        return Response({"farmId": farm.id, "sectors": serializer.data}, status=status.HTTP_200_OK)

    def post(self, request, farm_id):
        farm = self._get_farm(request, farm_id)
        if farm is None:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        serializer = SectorSerializer(data=request.data)
        if not serializer.is_valid():
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        try:
            sector = serializer.save(farm=farm)
        except IntegrityError:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"message": "Success", "sectorId": sector.id}, status=status.HTTP_201_CREATED)


class FarmSectorDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_sector(self, request, farm_id, sector_id):
        farm = get_object_or_404(Farm, id=farm_id)
        if _forbidden(request, farm.user_id):
            return None
        sector = get_object_or_404(Sector, id=sector_id, farm=farm)
        return sector

    def get(self, request, farm_id, sector_id):
        sector = self._get_sector(request, farm_id, sector_id)
        if sector is None:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        serializer = SectorSerializer(sector)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request, farm_id, sector_id):
        sector = self._get_sector(request, farm_id, sector_id)
        if sector is None:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        serializer = SectorSerializer(sector, data=request.data, partial=True)
        if not serializer.is_valid():
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        serializer.save()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)

    def delete(self, request, farm_id, sector_id):
        sector = self._get_sector(request, farm_id, sector_id)
        if sector is None:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        sector.delete()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class FarmSectorStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_sector(self, request, farm_id, sector_id):
        farm = get_object_or_404(Farm, id=farm_id)
        if _forbidden(request, farm.user_id):
            return None
        return get_object_or_404(Sector, id=sector_id, farm=farm)

    def get(self, request, farm_id, sector_id, status_name):
        sector = self._get_sector(request, farm_id, sector_id)
        if sector is None:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        name = _normalize_status_name(status_name)
        field_map = {
            "soil_temperature": "soil_temperature",
            "soil_humidity": "soil_humidity",
            "soil_ph": "soil_ph",
            "soil_npk": "soil_npk",
            "illumination": "illumination",
            "temperature": "air_temperature",
            "humidity": "air_humidity",
            "severity": "severity",
        }
        field = field_map.get(name)
        if field is None:
            return Response({"error": "Invalid status_name"}, status=status.HTTP_400_BAD_REQUEST)
        return Response(
            {"sectorId": sector.id, "statusName": name, "value": getattr(sector, field)},
            status=status.HTTP_200_OK,
        )

    def post(self, request, farm_id, sector_id, status_name):
        sector = self._get_sector(request, farm_id, sector_id)
        if sector is None:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        name = _normalize_status_name(status_name)
        field_map = {
            "soil_temperature": "soil_temperature",
            "soil_humidity": "soil_humidity",
            "soil_ph": "soil_ph",
            "soil_npk": "soil_npk",
            "illumination": "illumination",
            "temperature": "air_temperature",
            "humidity": "air_humidity",
            "severity": "severity",
        }
        field = field_map.get(name)
        if field is None:
            return Response({"error": "Invalid status_name"}, status=status.HTTP_400_BAD_REQUEST)
        value = (request.data or {}).get("value", None)
        if value is None:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        setattr(sector, field, value)
        sector.save(update_fields=[field])
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class SectorPhotosView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, sector_id):
        sector = get_object_or_404(Sector, id=sector_id)
        if _forbidden(request, sector.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        include_deleted = (request.query_params.get("includeDeleted") or "").lower() == "true"
        photos_qs = sector.photos.all().order_by("-created_at")
        if not include_deleted:
            photos_qs = photos_qs.filter(delete_at__isnull=True)

        serializer = PlantPhotoSerializer(photos_qs, many=True, context={"request": request})
        return Response({"sectorId": sector.id, "photos": serializer.data}, status=status.HTTP_200_OK)

    def post(self, request, sector_id):
        sector = get_object_or_404(Sector, id=sector_id)
        if _forbidden(request, sector.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        image = request.FILES.get("image")
        if image is not None:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        data = request.data or {}
        origin_url = data.get("originUrl") or data.get("origin_url") or data.get("imageUrl") or data.get("image")
        seg_url = data.get("segUrl") or data.get("seg_url")
        if not origin_url and not seg_url:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        level_value = data.get("level")
        info_text = data.get("infoText") or data.get("info_text") or data.get("info") or _info_text_from_level(level_value)
        photo = PlantPhoto.objects.create(
            sector=sector,
            origin_url=origin_url,
            seg_url=seg_url,
            level=level_value,
            info_text=info_text,
        )
        serializer = PlantPhotoSerializer(photo, context={"request": request})
        return Response(
            {"message": "Success", "photoId": photo.id, "photo": serializer.data},
            status=status.HTTP_201_CREATED,
        )


class SectorPhotoLatestView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, sector_id):
        sector = get_object_or_404(Sector, id=sector_id)
        if _forbidden(request, sector.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        photo = sector.photos.filter(delete_at__isnull=True).order_by("-created_at").first()
        if not photo:
            return Response({"error": "Photo not found"}, status=status.HTTP_404_NOT_FOUND)
        serializer = PlantPhotoSerializer(photo, context={"request": request})
        return Response({"photo": serializer.data}, status=status.HTTP_200_OK)


class PhotoDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, photo_id):
        photo = get_object_or_404(PlantPhoto, id=photo_id)
        if _forbidden(request, photo.sector.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        if not photo.is_checked:
            photo.is_checked = True
            photo.save(update_fields=["is_checked"])
        serializer = PlantPhotoSerializer(photo, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request, photo_id):
        """
        Clear a specific image variant of the photo.
        Body: { "variant": "origin" | "seg" | "box" }
        If all urls become empty, soft-delete (delete_at timestamp).
        """
        photo = get_object_or_404(PlantPhoto, id=photo_id)
        if _forbidden(request, photo.sector.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        variant = (request.data or {}).get("variant")
        field = None
        if variant == "origin":
            field = "origin_url"
        elif variant == "seg":
            field = "seg_url"
        elif variant == "box":
            field = "box_url"
        else:
            return Response({"error": "Invalid variant"}, status=status.HTTP_400_BAD_REQUEST)

        setattr(photo, field, None)
        # If no images left, mark as deleted
        if not any([photo.origin_url, photo.seg_url, photo.box_url]):
            photo.delete_at = timezone.now()
            update_fields = [field, "delete_at"]
        else:
            update_fields = [field]
        photo.save(update_fields=update_fields)

        serializer = PlantPhotoSerializer(photo, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    def delete(self, request, photo_id):
        photo = get_object_or_404(PlantPhoto, id=photo_id)
        if _forbidden(request, photo.sector.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        photo.delete_at = timezone.now()
        photo.save(update_fields=["delete_at"])
        return Response({"message": "Success", "photoId": photo.id}, status=status.HTTP_200_OK)


class SectorJsonUrlView(APIView):
    """
    POST /api/sectors/{sector_id}/json-url
    Body: { "jsonUrl": "https://.../sector.json" }

    Stores the external sector JSON URL into Sector.json_url.
    """

    permission_classes = [AllowAny]
    parser_classes = [JSONParser]

    def post(self, request, sector_id):
        sector = get_object_or_404(Sector, id=sector_id)
        if request.user.is_authenticated and _forbidden(request, sector.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        serializer = SectorJsonUrlSerializer(data=request.data)
        if not serializer.is_valid():
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        json_url = serializer.validated_data["jsonUrl"]
        sector.json_url = json_url
        sector.save(update_fields=["json_url", "updated_at"])

        # Fetch JSON payload from json_url
        payload = {}
        try:
            res = requests.get(json_url, timeout=5)
            res.raise_for_status()
            payload = res.json() if res.text else {}
        except Exception:
            payload = {}

        # Extract severity and updated_at
        severity = None
        if isinstance(payload, dict):
            severity = (
                payload.get("final_severity_score")
                or payload.get("severity")
                or payload.get("pest")
                or payload.get("risk")
            )
        updated_raw = None
        if isinstance(payload, dict):
            updated_raw = payload.get("updated_at") or payload.get("updatedAt") or payload.get("timestamp")
        updated_dt = parse_datetime(updated_raw) if isinstance(updated_raw, str) else None
        if updated_dt is None and isinstance(updated_raw, (int, float)):
            try:
                updated_dt = timezone.datetime.fromtimestamp(updated_raw, tz=timezone.get_current_timezone())
            except Exception:
                updated_dt = None

        if severity is not None:
            try:
                sector.severity = float(severity)
            except Exception:
                pass
        if updated_dt:
            Sector.objects.filter(pk=sector.pk).update(updated_at=updated_dt)
        else:
            sector.save(update_fields=["severity", "updated_at"] if severity is not None else ["updated_at"])

        # Patrol session tracking: mark patrol complete when all sectors updated.
        farm = sector.farm
        with transaction.atomic():
            session = (
                PatrolSession.objects.select_for_update()
                .filter(farm=farm, completed_at__isnull=True)
                .order_by("-started_at")
                .first()
            )
            if session is None:
                session = PatrolSession.objects.create(
                    farm=farm,
                    expected_sectors=farm.sectors.count(),
                    updated_count=0,
                    updated_sector_ids=[],
                )

            updated_ids = session.updated_sector_ids or []
            if sector.id not in updated_ids:
                updated_ids.append(sector.id)
                session.updated_sector_ids = updated_ids
                session.updated_count = len(updated_ids)

            patrol_start_ts = session.started_at or timezone.now()

            # Save gallery images into PlantPhoto
            images = []
            if isinstance(payload, dict):
                images = (
                    payload.get("image_results")
                    or payload.get("gallery")
                    or payload.get("images")
                    or payload.get("photos")
                    or payload.get("plantPhotos")
                    or []
                )
            if isinstance(images, list):
                for item in images:
                    if not isinstance(item, dict):
                        continue
                    origin_url = (
                        item.get("original_url")
                        or item.get("origin_url")
                        or item.get("originUrl")
                        or item.get("origin")
                    )
                    seg_url = (
                        item.get("seg_url")
                        or item.get("segUrl")
                        or item.get("segmented")
                        or item.get("mask_url")
                    )
                    box_url = (
                        item.get("box_url")
                        or item.get("boxUrl")
                        or item.get("bbox_url")
                        or item.get("bboxUrl")
                    )
                    level = item.get("level") or item.get("severity") or item.get("severity_score")
                    info_text = item.get("info_text") or item.get("infoText") or item.get("info") or _info_text_from_level(level)
                    ts_raw = item.get("time_stamp") or item.get("timeStamp") or item.get("timestamp")
                    ts = parse_datetime(ts_raw) if isinstance(ts_raw, str) else None
                    if ts is None and isinstance(ts_raw, (int, float)):
                        try:
                            ts = timezone.datetime.fromtimestamp(ts_raw, tz=timezone.get_current_timezone())
                        except Exception:
                            ts = None
                    PlantPhoto.objects.create(
                        sector=sector,
                        time_stamp=ts or patrol_start_ts,
                        origin_url=origin_url,
                        seg_url=seg_url,
                        box_url=box_url,
                        level=level,
                        info_text=info_text,
                    )

            if session.expected_sectors > 0 and session.updated_count >= session.expected_sectors:
                session.completed_at = timezone.now()
                session.save(update_fields=["updated_sector_ids", "updated_count", "completed_at"])
                FarmLog.objects.create(
                    farm=farm,
                    sector=None,
                    title="순찰 완료",
                    content="모든 섹터의 json_url이 갱신되어 순찰 완료로 기록되었습니다.",
                    category="시스템",
                    progression_rate=100,
                )
            else:
                session.save(update_fields=["updated_sector_ids", "updated_count"])

        return Response({"sectorId": sector.id, "jsonUrl": sector.json_url}, status=status.HTTP_200_OK)


class FarmLogsView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_farm(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        if _forbidden(request, farm.user_id):
            return None
        return farm

    def get(self, request, farm_id):
        farm = self._get_farm(request, farm_id)
        if farm is None:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        serializer = FarmLogSerializer(farm.logs.all().order_by("-create_time")[:200], many=True)
        return Response({"farmId": farm.id, "logs": serializer.data}, status=status.HTTP_200_OK)

    def post(self, request, farm_id):
        farm = self._get_farm(request, farm_id)
        if farm is None:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        data = request.data or {}
        title = data.get("title")
        category = data.get("type") or data.get("category")
        if not title or not category:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        sector_id = data.get("sectorId")
        sector = None
        if sector_id:
            sector = Sector.objects.filter(id=sector_id, farm=farm).first()
        log = FarmLog.objects.create(
            farm=farm,
            sector=sector,
            title=title,
            content=data.get("content", ""),
            category=category,
            progression_rate=data.get("progressionRate", 0),
        )
        serializer = FarmLogSerializer(log)
        return Response({"message": "Success", "logId": log.id, "log": serializer.data}, status=status.HTTP_201_CREATED)


class FarmMapView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        if _forbidden(request, farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        if not hasattr(farm, "map"):
            return Response({"error": "Map not found"}, status=status.HTTP_404_NOT_FOUND)
        serializer = MapSerializer(farm.map)
        return Response({"farmId": farm.id, "map": serializer.data}, status=status.HTTP_200_OK)

    def put(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        if _forbidden(request, farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        map_data = (request.data or {}).get("mapData")
        if map_data is None:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        map_obj, _ = Map.objects.get_or_create(farm=farm)
        map_obj.map_data = map_data
        map_obj.save(update_fields=["map_data", "updated_at"])
        serializer = MapSerializer(map_obj)
        return Response({"message": "Success", "farmId": farm.id, "map": serializer.data}, status=status.HTTP_200_OK)


class DashboardRealtimeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({"error": "Not implemented"}, status=status.HTTP_501_NOT_IMPLEMENTED)


class WarningLogView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class SectorMqttDataView(APIView):
    """
    GET /api/farms/{farm_id}/sectors/{sector_id}/sensor-data
    - Subscribe to MQTT topic farms/{farm_id}/sectors/{sector_id}/sensor_data
    - Return the latest message (wait up to timeout seconds)
    """
    permission_classes = [IsAuthenticated]
    payload_holder = {}

    def _get_sector(self, request, farm_id, sector_id):
        farm = get_object_or_404(Farm, id=farm_id)
        if _forbidden(request, farm.user_id):
            return None
        return get_object_or_404(Sector, farm=farm, id=sector_id)

    def get(self, request, farm_id, sector_id):
        sector = self._get_sector(request, farm_id, sector_id)
        if sector is None:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        host = getattr(settings, "MQTT_HOST", "192.168.100.60")
        port = int(getattr(settings, "MQTT_PORT", 1884))
        timeout = float(request.query_params.get("timeout", 5.5))
        topic = f"farms/{farm_id}/sectors/{sector.id}/sensor_data"

        try:
            import paho.mqtt.client as mqtt
        except Exception:
            return Response({"error": "MQTT client not available"}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        done = threading.Event()

        def on_connect(client, userdata, flags, rc, properties=None):
            if rc == 0:
                client.subscribe(topic, qos=0)
            else:
                self.payload_holder["error"] = f"MQTT connect failed: rc={rc}"
                done.set()

        def on_message(client, userdata, msg):
            try:
                raw = msg.payload.decode("utf-8", errors="replace")
                self.payload_holder["data"] = json.loads(raw)
            except Exception:
                self.payload_holder["data"] = {"raw": msg.payload.decode("utf-8", errors="replace")}
            done.set()
            client.disconnect()

        client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, protocol=mqtt.MQTTv311)
        client.on_connect = on_connect
        client.on_message = on_message

        try:
            client.connect(host, port, keepalive=10)
        except Exception as exc:
            return Response({"error": f"MQTT connect error: {exc}"}, status=status.HTTP_502_BAD_GATEWAY)

        client.loop_start()
        got = done.wait(timeout)
        client.loop_stop()

        if not got:
            return Response(
                {"error": "MQTT timeout", "topic": topic, "timeout": timeout},
                status=status.HTTP_504_GATEWAY_TIMEOUT,
            )

        if "error" in self.payload_holder:
            return Response({"error": self.payload_holder["error"]}, status=status.HTTP_502_BAD_GATEWAY)

        data = self.payload_holder.get("data") or {}

        # Overwrite sector sensor values based on incoming payload
        soil_npk = data.get("soil_npk") or {}
        npk = {
            "N": soil_npk.get("soil_n") if isinstance(soil_npk, dict) else None,
            "P": soil_npk.get("soil_p") if isinstance(soil_npk, dict) else None,
            "K": soil_npk.get("soil_k") if isinstance(soil_npk, dict) else None,
        }
        sector.soil_temperature = data.get("soil_temperature", sector.soil_temperature)
        sector.soil_humidity = data.get("soil_humidity", sector.soil_humidity)
        sector.soil_ph = data.get("soil_ph", sector.soil_ph)
        sector.soil_npk = {k: v for k, v in npk.items() if v is not None} or sector.soil_npk
        sector.air_temperature = data.get("air_temperature", sector.air_temperature)
        sector.air_humidity = data.get("air_humidity", sector.air_humidity)
        sector.illumination = data.get("illumination", sector.illumination)
        sector.save()

        # log receipt
        FarmLog.objects.create(
            farm_id=farm_id,
            sector=sector,
            title="Sensor data received",
            content=f"Sensor payload: {json.dumps(data, ensure_ascii=False)}",
            category="SENSOR",
        )

        return Response(
            {
                "farmId": farm_id,
                "sectorId": sector.id,
                "topic": topic,
                "data": data,
                "sectorUpdatedAt": sector.updated_at,
            },
            status=status.HTTP_200_OK,
        )
