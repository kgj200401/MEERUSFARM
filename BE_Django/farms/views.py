from django.db import IntegrityError
from django.conf import settings
import json
import threading
from django.utils import timezone
from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from .models import (
    Farm,
    Sector,
    Plant,
    PlantPhoto,
    PhotoDetection,
    Map,
    FarmLog,
    Report,
    ReportSummary,
    ReportLog,
    FarmSetting,
)
from .serializers import (
    FarmCreateSerializer,
    FarmDetailSerializer,
    SectorSerializer,
    PlantSerializer,
    PlantPhotoSerializer,
    FarmLogSerializer,
    MapSerializer,
    ReportSerializer,
    ReportSummarySerializer,
    FarmSettingSerializer,
)

def _is_staff(user):
    return bool(getattr(user, "is_staff", False) or getattr(user, "is_superuser", False))

def _forbidden(request, owner_id):
    return not (request.user.id == owner_id or _is_staff(request.user))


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
            "pest": "pest",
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
            "pest": "pest",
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
            farm.total_temperature = sum(s.temperature for s in sectors) / len(sectors)
            farm.total_humidity = sum(s.humidity for s in sectors) / len(sectors)
            farm.illumination = sum(s.illumination for s in sectors) / len(sectors)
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
        farm.save(update_fields=["total_temperature", "total_humidity", "illumination", "NPK"])

        return Response(
            {
                "message": "Success",
                "farmId": farm.id,
                "updated": {
                    "totalTemperature": farm.total_temperature,
                    "totalHumidity": farm.total_humidity,
                    "illumination": farm.illumination,
                    "NPK": farm.NPK,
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
            "temperature": "temperature",
            "humidity": "humidity",
            "pest": "pest",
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
            "temperature": "temperature",
            "humidity": "humidity",
            "pest": "pest",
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


class SectorRefreshAvgView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, sector_id):
        sector = get_object_or_404(Sector, id=sector_id)
        if _forbidden(request, sector.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        plants = list(sector.plants.all())
        if plants:
            sector.illumination = sum(p.illumination for p in plants) / len(plants)
            sector.temperature = sum(p.temperature for p in plants) / len(plants)
            sector.humidity = sum(p.humidity for p in plants) / len(plants)
        else:
            sector.illumination = 0
            sector.temperature = 0
            sector.humidity = 0
        sector.save(update_fields=["illumination", "temperature", "humidity"])
        return Response({"message": "Success", "sectorId": sector.id}, status=status.HTTP_200_OK)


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

    def delete(self, request, photo_id):
        photo = get_object_or_404(PlantPhoto, id=photo_id)
        if _forbidden(request, photo.sector.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        photo.delete_at = timezone.now()
        photo.save(update_fields=["delete_at"])
        return Response({"message": "Success", "photoId": photo.id}, status=status.HTTP_200_OK)


class PlantView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def get(self, request, plant_id):
        plant = get_object_or_404(Plant, id=plant_id)
        if _forbidden(request, plant.sector.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        serializer = PlantSerializer(plant)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request, plant_id):
        plant = get_object_or_404(Plant, id=plant_id)
        if _forbidden(request, plant.sector.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        image = request.FILES.get("image")
        if image is None:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        status_value = (request.data or {}).get("status", "NORMAL")
        photo = PlantPhoto.objects.create(
            sector=plant.sector,
            plant=plant,
            image=image,
            status=status_value,
        )
        detections_data = request.data.get("detections")
        detections = []
        if detections_data:
            # accept JSON string or list
            if isinstance(detections_data, str):
                try:
                    import json
                    detections_data = json.loads(detections_data)
                except Exception:
                    detections_data = []
            if isinstance(detections_data, list):
                for item in detections_data:
                    det = PhotoDetection.objects.create(
                        photo=photo,
                        label=item.get("label", ""),
                        confidence=item.get("confidence", 0),
                        bbox=item.get("bbox", []),
                    )
                    detections.append(
                        {
                            "detectionId": det.id,
                            "label": det.label,
                            "confidence": det.confidence,
                            "bbox": det.bbox,
                        }
                    )

        plant.last_analyzed_at = timezone.now()
        plant.save(update_fields=["last_analyzed_at"])

        serializer = PlantPhotoSerializer(photo, context={"request": request})
        return Response(
            {
                "message": "Success",
                "plantId": plant.id,
                "photoId": photo.id,
                "photo": serializer.data,
                "detections": detections,
            },
            status=status.HTTP_200_OK,
        )

    def delete(self, request, plant_id):
        plant = get_object_or_404(Plant, id=plant_id)
        if _forbidden(request, plant.sector.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        plant.delete()
        return Response({"message": "Success", "plantId": plant_id}, status=status.HTTP_200_OK)


class SectorPlantCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, sector_id):
        sector = get_object_or_404(Sector, id=sector_id)
        if _forbidden(request, sector.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        data = request.data or {}
        status_value = data.get("status", "NORMAL")
        plant = Plant.objects.create(
            sector=sector,
            status=status_value,
            illumination=data.get("illumination", 0),
            temperature=data.get("temperature", 0),
            humidity=data.get("humidity", 0),
        )
        serializer = PlantSerializer(plant)
        return Response({"message": "Success", "plantId": plant.id, "plant": serializer.data}, status=status.HTTP_201_CREATED)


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


class FarmReportsCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        if _forbidden(request, farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        reports = Report.objects.filter(farm=farm).order_by("-create_time")
        serializer = ReportSerializer(reports, many=True)
        return Response({"farmId": farm.id, "reports": serializer.data}, status=status.HTTP_200_OK)

    def post(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        if _forbidden(request, farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        data = request.data or {}
        risk = data.get("risk")
        content = data.get("content")
        if risk is None or content is None:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        report = Report.objects.create(farm=farm, risk=risk, content=content)
        related_ids = data.get("relatedLogIds") or []
        if isinstance(related_ids, str):
            try:
                import json
                related_ids = json.loads(related_ids)
            except Exception:
                related_ids = []
        for log_id in related_ids:
            ReportLog.objects.create(report=report, log_type="farm", log_id=log_id)
        serializer = ReportSerializer(report)
        return Response({"message": "Success", "reportId": report.id, "report": serializer.data}, status=status.HTTP_201_CREATED)


class ReportDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, report_id):
        report = get_object_or_404(Report, id=report_id)
        if _forbidden(request, report.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        related_ids = list(report.report_logs.values_list("log_id", flat=True))
        serializer = ReportSerializer(report)
        payload = serializer.data
        payload["relatedLogIds"] = related_ids
        return Response(payload, status=status.HTTP_200_OK)

    def post(self, request, report_id):
        report = get_object_or_404(Report, id=report_id)
        if _forbidden(request, report.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        data = request.data or {}
        updated = False
        if "risk" in data:
            report.risk = data.get("risk")
            updated = True
        if "content" in data:
            report.content = data.get("content")
            updated = True
        if updated:
            report.save(update_fields=["risk", "content"])
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class ReportSummaryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, report_id):
        report = get_object_or_404(Report, id=report_id)
        if _forbidden(request, report.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        summary = getattr(report, "summary", None)
        if summary is None:
            return Response({"error": "Report not found"}, status=status.HTTP_404_NOT_FOUND)
        serializer = ReportSummarySerializer(summary)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request, report_id):
        report = get_object_or_404(Report, id=report_id)
        if _forbidden(request, report.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        content = (request.data or {}).get("content")
        if content is None:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        summary, _ = ReportSummary.objects.get_or_create(report=report)
        summary.content = content
        summary.save(update_fields=["content"])
        serializer = ReportSummarySerializer(summary)
        return Response({"message": "Success", "summary": serializer.data}, status=status.HTTP_200_OK)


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
        # keep legacy fields in sync
        sector.temperature = sector.air_temperature
        sector.humidity = sector.air_humidity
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
