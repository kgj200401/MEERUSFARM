import json
from datetime import timedelta

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_datetime, parse_date

from .models import (
    Farm,
    Sector,
    Plant,
    PlantPhoto,
    PhotoDetection,
    FarmLog,
    Report,
    ReportLog,
    Map,
)
from .serializers import FarmCreateSerializer, FarmDetailSerializer


class FarmCreateView(APIView):
    """
    POST /api/farms
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        farms = Farm.objects.filter(user=request.user).order_by("id")
        return Response(
            {
                "farms": [
                    {
                        "farmId": f.id,
                        "address": f.address,
                        "row": f.row,
                        "column": f.column,
                        "floors": f.floors,
                        "name": f.address or f"Farm {f.id}",
                    }
                    for f in farms
                ]
            },
            status=status.HTTP_200_OK,
        )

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
    PATCH  /api/farms/{farm_id}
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

        if farm.user_id != request.user.id:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        data = FarmDetailSerializer(farm).data
        return Response(data, status=status.HTTP_200_OK)

    def delete(self, request, farm_id):
        farm = self.get_object(farm_id)
        if farm is None:
            return Response({"error": "Farm not found"}, status=status.HTTP_404_NOT_FOUND)

        if farm.user_id != request.user.id:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        farm.delete()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)

    def patch(self, request, farm_id):
        farm = self.get_object(farm_id)
        if farm is None:
            return Response({"error": "Farm not found"}, status=status.HTTP_404_NOT_FOUND)

        if farm.user_id != request.user.id:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        data = request.data or {}
        updated = False
        for field in ["address", "row", "column", "floors"]:
            if field in data:
                setattr(farm, field, data.get(field))
                updated = True

        if not updated:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        farm.save()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


def _require_farm_owner(request, farm: Farm):
    if farm.user_id != request.user.id:
        return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
    return None


def _build_image_url(request, image_field):
    if not image_field:
        return None
    try:
        return request.build_absolute_uri(image_field.url)
    except Exception:
        return image_field.url


class FarmStatusView(APIView):
    permission_classes = [IsAuthenticated]

    FIELD_MAP = {
        "total_temperature": "total_temperature",
        "total_humidity": "total_humidity",
        "illumination": "illumination",
        "ph": "pH",
        "pH": "pH",
        "npk": "NPK",
        "NPK": "NPK",
        "pest": "pest",
        "row": "row",
        "column": "column",
        "floors": "floors",
    }

    def get(self, request, farm_id, status_name):
        farm = get_object_or_404(Farm, id=farm_id)
        forbidden = _require_farm_owner(request, farm)
        if forbidden:
            return forbidden

        key = self.FIELD_MAP.get(status_name) or self.FIELD_MAP.get(status_name.lower())
        if not key:
            return Response({"error": "Invalid status_name"}, status=status.HTTP_400_BAD_REQUEST)

        value = getattr(farm, key, None)
        return Response(
            {"farmId": farm.id, "statusName": status_name, "value": value},
            status=status.HTTP_200_OK,
        )

    def post(self, request, farm_id, status_name):
        farm = get_object_or_404(Farm, id=farm_id)
        forbidden = _require_farm_owner(request, farm)
        if forbidden:
            return forbidden

        key = self.FIELD_MAP.get(status_name) or self.FIELD_MAP.get(status_name.lower())
        if not key:
            return Response({"error": "Invalid status_name"}, status=status.HTTP_400_BAD_REQUEST)

        value = (request.data or {}).get("value")
        if value is None:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        setattr(farm, key, value)
        farm.save(update_fields=[key])
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class FarmRefreshAvgView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        forbidden = _require_farm_owner(request, farm)
        if forbidden:
            return forbidden

        sectors = Sector.objects.filter(farm=farm)
        if not sectors.exists():
            return Response({"error": "Farm not found"}, status=status.HTTP_404_NOT_FOUND)

        def avg(field):
            vals = [getattr(s, field) for s in sectors if getattr(s, field) is not None]
            return sum(vals) / len(vals) if vals else 0

        farm.total_temperature = avg("temperature")
        farm.total_humidity = avg("humidity")
        farm.illumination = avg("illumination")
        farm.save(update_fields=["total_temperature", "total_humidity", "illumination"])

        return Response(
            {
                "message": "Success",
                "farmId": farm.id,
                "updated": {
                    "totalTemperature": farm.total_temperature,
                    "totalHumidity": farm.total_humidity,
                    "illumination": farm.illumination,
                },
            },
            status=status.HTTP_200_OK,
        )


class SectorListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        forbidden = _require_farm_owner(request, farm)
        if forbidden:
            return forbidden

        sectors = Sector.objects.filter(farm=farm).order_by("id")
        return Response(
            {
                "farmId": farm.id,
                "sectors": [
                    {
                        "sectorId": s.id,
                        "name": s.name,
                        "row": s.row,
                        "col": s.col,
                        "soilTemperature": s.soil_temperature,
                        "soilHumidity": s.soil_humidity,
                        "soilPh": s.soil_ph,
                        "soilNpk": s.soil_npk,
                        "illumination": s.illumination,
                        "temperature": s.temperature,
                        "humidity": s.humidity,
                        "pest": s.pest,
                    }
                    for s in sectors
                ],
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        forbidden = _require_farm_owner(request, farm)
        if forbidden:
            return forbidden

        data = request.data or {}
        name = data.get("name")
        if not name:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        sector = Sector.objects.create(
            farm=farm,
            name=name,
            row=data.get("row"),
            col=data.get("col"),
            soil_temperature=data.get("soilTemperature") or 0,
            soil_humidity=data.get("soilHumidity") or 0,
            soil_ph=data.get("soilPh") or 0,
            soil_npk=data.get("soilNpk") or {},
            pest=data.get("pest") or 0,
        )
        return Response(
            {"message": "Success", "sectorId": sector.id},
            status=status.HTTP_201_CREATED,
        )


class SectorDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, farm_id, sector_id):
        farm = get_object_or_404(Farm, id=farm_id)
        forbidden = _require_farm_owner(request, farm)
        if forbidden:
            return forbidden

        sector = get_object_or_404(Sector, id=sector_id, farm=farm)
        return Response(
            {
                "farmId": farm.id,
                "sectorId": sector.id,
                "name": sector.name,
                "row": sector.row,
                "col": sector.col,
                "soilTemperature": sector.soil_temperature,
                "soilHumidity": sector.soil_humidity,
                "soilPh": sector.soil_ph,
                "soilNpk": sector.soil_npk,
                "illumination": sector.illumination,
                "temperature": sector.temperature,
                "humidity": sector.humidity,
                "pest": sector.pest,
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request, farm_id, sector_id):
        farm = get_object_or_404(Farm, id=farm_id)
        forbidden = _require_farm_owner(request, farm)
        if forbidden:
            return forbidden

        sector = get_object_or_404(Sector, id=sector_id, farm=farm)
        data = request.data or {}

        for field, key in [
            ("name", "name"),
            ("row", "row"),
            ("col", "col"),
            ("soil_temperature", "soilTemperature"),
            ("soil_humidity", "soilHumidity"),
            ("soil_ph", "soilPh"),
            ("soil_npk", "soilNpk"),
            ("pest", "pest"),
        ]:
            if key in data:
                setattr(sector, field, data.get(key))

        sector.save()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class SectorStatusView(APIView):
    permission_classes = [IsAuthenticated]

    FIELD_MAP = {
        "soil_temperature": "soil_temperature",
        "soil_humidity": "soil_humidity",
        "soil_ph": "soil_ph",
        "soil_npk": "soil_npk",
        "illumination": "illumination",
        "temperature": "temperature",
        "humidity": "humidity",
        "pest": "pest",
    }

    def get(self, request, farm_id, sector_id, status_name):
        farm = get_object_or_404(Farm, id=farm_id)
        forbidden = _require_farm_owner(request, farm)
        if forbidden:
            return forbidden

        sector = get_object_or_404(Sector, id=sector_id, farm=farm)
        key = self.FIELD_MAP.get(status_name)
        if not key:
            return Response({"error": "Invalid status_name"}, status=status.HTTP_400_BAD_REQUEST)
        value = getattr(sector, key, None)
        return Response(
            {
                "farmId": farm.id,
                "sectorId": sector.id,
                "statusName": status_name,
                "value": value,
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request, farm_id, sector_id, status_name):
        farm = get_object_or_404(Farm, id=farm_id)
        forbidden = _require_farm_owner(request, farm)
        if forbidden:
            return forbidden

        sector = get_object_or_404(Sector, id=sector_id, farm=farm)
        key = self.FIELD_MAP.get(status_name)
        if not key:
            return Response({"error": "Invalid status_name"}, status=status.HTTP_400_BAD_REQUEST)

        value = (request.data or {}).get("value")
        if value is None:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        setattr(sector, key, value)
        sector.save(update_fields=[key])
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class SectorPhotoListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, sector_id):
        sector = get_object_or_404(Sector, id=sector_id)
        forbidden = _require_farm_owner(request, sector.farm)
        if forbidden:
            return forbidden

        qs = PlantPhoto.objects.filter(sector=sector).order_by("-created_at")
        status_filter = request.query_params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter)

        include_deleted = request.query_params.get("includeDeleted")
        if not include_deleted or str(include_deleted).lower() not in ("true", "1", "yes"):
            qs = qs.filter(delete_at__isnull=True)

        limit = int(request.query_params.get("limit") or 20)
        qs = qs[:limit]

        return Response(
            {
                "sectorId": sector.id,
                "photos": [
                    {
                        "photoId": p.id,
                        "imageUrl": _build_image_url(request, p.image),
                        "status": p.status,
                        "createdAt": p.created_at,
                        "deleteAt": p.delete_at,
                    }
                    for p in qs
                ],
            },
            status=status.HTTP_200_OK,
        )


class PhotoDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, photo_id):
        photo = get_object_or_404(PlantPhoto, id=photo_id)
        forbidden = _require_farm_owner(request, photo.sector.farm)
        if forbidden:
            return forbidden

        return Response(
            {
                "photoId": photo.id,
                "farmId": photo.sector.farm_id,
                "sectorId": photo.sector_id,
                "plantId": photo.plant_id,
                "imageUrl": _build_image_url(request, photo.image),
                "status": photo.status,
                "createdAt": photo.created_at,
                "deleteAt": photo.delete_at,
            },
            status=status.HTTP_200_OK,
        )

    def delete(self, request, photo_id):
        photo = get_object_or_404(PlantPhoto, id=photo_id)
        forbidden = _require_farm_owner(request, photo.sector.farm)
        if forbidden:
            return forbidden

        hard = request.query_params.get("hard")
        if hard and str(hard).lower() in ("true", "1", "yes"):
            photo.delete()
            return Response({"message": "Success", "photoId": photo_id, "deleted": True}, status=status.HTTP_200_OK)

        photo.delete_at = timezone.now() + timedelta(days=7)
        photo.save(update_fields=["delete_at"])
        return Response(
            {"message": "Success", "photoId": photo.id, "deleteAt": photo.delete_at},
            status=status.HTTP_200_OK,
        )


class SectorPhotoLatestView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, sector_id):
        sector = get_object_or_404(Sector, id=sector_id)
        forbidden = _require_farm_owner(request, sector.farm)
        if forbidden:
            return forbidden

        photo = (
            PlantPhoto.objects.filter(sector=sector, delete_at__isnull=True)
            .order_by("-created_at")
            .first()
        )
        if not photo:
            return Response({"error": "No photos found"}, status=status.HTTP_404_NOT_FOUND)

        return Response(
            {
                "sectorId": sector.id,
                "photo": {
                    "photoId": photo.id,
                    "imageUrl": _build_image_url(request, photo.image),
                    "status": photo.status,
                    "createdAt": photo.created_at,
                },
            },
            status=status.HTTP_200_OK,
        )


class SectorRefreshAvgView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, sector_id):
        sector = get_object_or_404(Sector, id=sector_id)
        forbidden = _require_farm_owner(request, sector.farm)
        if forbidden:
            return forbidden

        plants = Plant.objects.filter(sector=sector)
        if not plants.exists():
            return Response({"error": "Sector not found"}, status=status.HTTP_404_NOT_FOUND)

        def avg(field):
            vals = [getattr(p, field) for p in plants if getattr(p, field) is not None]
            return sum(vals) / len(vals) if vals else 0

        sector.illumination = avg("illumination")
        sector.temperature = avg("temperature")
        sector.humidity = avg("humidity")
        sector.save(update_fields=["illumination", "temperature", "humidity"])

        return Response(
            {
                "message": "Success",
                "sectorId": sector.id,
                "updated": {
                    "illumination": sector.illumination,
                    "temperature": sector.temperature,
                    "humidity": sector.humidity,
                },
            },
            status=status.HTTP_200_OK,
        )


class PlantCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, sector_id):
        sector = get_object_or_404(Sector, id=sector_id)
        forbidden = _require_farm_owner(request, sector.farm)
        if forbidden:
            return forbidden

        data = request.data or {}
        plant = Plant.objects.create(
            sector=sector,
            status=data.get("status") or "NORMAL",
            illumination=data.get("illumination") or 0,
            temperature=data.get("temperature") or 0,
            humidity=data.get("humidity") or 0,
        )
        return Response(
            {"message": "Success", "plantId": plant.id, "sectorId": sector.id},
            status=status.HTTP_201_CREATED,
        )


class PlantDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, plant_id):
        plant = get_object_or_404(Plant, id=plant_id)
        forbidden = _require_farm_owner(request, plant.sector.farm)
        if forbidden:
            return forbidden

        latest_photo = (
            PlantPhoto.objects.filter(plant=plant, delete_at__isnull=True)
            .order_by("-created_at")
            .first()
        )

        summary = None
        if latest_photo:
            detections = PhotoDetection.objects.filter(photo=latest_photo)
            labels = {}
            for d in detections:
                labels[d.label] = labels.get(d.label, 0) + 1
            summary = {"totalCount": detections.count(), "labels": labels}

        return Response(
            {
                "plantId": plant.id,
                "sectorId": plant.sector_id,
                "farmId": plant.sector.farm_id,
                "illumination": plant.illumination,
                "temperature": plant.temperature,
                "humidity": plant.humidity,
                "status": plant.status,
                "lastAnalyzedAt": plant.last_analyzed_at,
                "latestPhoto": (
                    {
                        "photoId": latest_photo.id,
                        "imageUrl": _build_image_url(request, latest_photo.image),
                        "createdAt": latest_photo.created_at,
                        "status": latest_photo.status,
                    }
                    if latest_photo
                    else None
                ),
                "latestDetectionsSummary": summary,
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request, plant_id):
        plant = get_object_or_404(Plant, id=plant_id)
        forbidden = _require_farm_owner(request, plant.sector.farm)
        if forbidden:
            return forbidden

        image = request.FILES.get("image")
        if not image:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        if not image.content_type or not image.content_type.startswith("image/"):
            return Response({"error": "Unsupported media type"}, status=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE)

        captured_at = request.data.get("capturedAt")
        created_at = parse_datetime(captured_at) if captured_at else None

        photo = PlantPhoto.objects.create(
            sector=plant.sector,
            plant=plant,
            image=image,
            status=plant.status,
            created_at=created_at or timezone.now(),
        )

        detections_payload = []
        raw = request.data.get("detections")
        if raw:
            try:
                detections_payload = json.loads(raw)
            except Exception:
                detections_payload = []

        created = []
        labels = {}
        for det in detections_payload or []:
            label = det.get("label")
            confidence = det.get("confidence") or 0
            bbox = det.get("bbox") or []
            if not label:
                continue
            created.append(
                PhotoDetection.objects.create(
                    photo=photo,
                    label=label,
                    confidence=confidence,
                    bbox=bbox,
                )
            )
            labels[label] = labels.get(label, 0) + 1

        plant.last_analyzed_at = photo.created_at
        if created:
            plant.status = "ABNORMAL"
        plant.save(update_fields=["last_analyzed_at", "status"])

        return Response(
            {
                "message": "Success",
                "plantId": plant.id,
                "photoId": photo.id,
                "status": plant.status,
                "detections": [
                    {"label": d.label, "confidence": d.confidence, "bbox": d.bbox} for d in created
                ],
                "summary": {
                    "totalCount": len(created),
                    "labels": labels,
                },
            },
            status=status.HTTP_201_CREATED,
        )

    def delete(self, request, plant_id):
        plant = get_object_or_404(Plant, id=plant_id)
        forbidden = _require_farm_owner(request, plant.sector.farm)
        if forbidden:
            return forbidden

        plant.delete()
        return Response({"message": "Success", "plantId": plant_id, "deleted": True}, status=status.HTTP_200_OK)


class FarmLogView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        forbidden = _require_farm_owner(request, farm)
        if forbidden:
            return forbidden

        qs = FarmLog.objects.filter(farm=farm).order_by("-create_time")
        sector_id = request.query_params.get("sectorId")
        category = request.query_params.get("category")
        if sector_id:
            qs = qs.filter(sector_id=sector_id)
        if category:
            qs = qs.filter(category=category)

        from_q = request.query_params.get("from")
        to_q = request.query_params.get("to")
        if from_q:
            dt = parse_datetime(from_q)
            if dt:
                qs = qs.filter(create_time__gte=dt)
        if to_q:
            dt = parse_datetime(to_q)
            if dt:
                qs = qs.filter(create_time__lte=dt)

        page = int(request.query_params.get("page") or 1)
        size = int(request.query_params.get("size") or 20)
        offset = (page - 1) * size
        total = qs.count()
        logs = qs[offset:offset + size]

        return Response(
            {
                "logs": [
                    {
                        "logId": l.id,
                        "farmId": l.farm_id,
                        "sectorId": l.sector_id,
                        "title": l.title,
                        "category": l.category,
                        "content": l.content,
                        "progressionRate": l.progression_rate,
                        "createdAt": l.create_time,
                    }
                    for l in logs
                ],
                "page": page,
                "size": size,
                "total": total,
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        forbidden = _require_farm_owner(request, farm)
        if forbidden:
            return forbidden

        data = request.data or {}
        title = data.get("title")
        category = data.get("category")
        if not title or not category:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        log = FarmLog.objects.create(
            farm=farm,
            sector_id=data.get("sectorId"),
            title=title,
            category=category,
            content=data.get("content") or "",
            progression_rate=data.get("progressionRate") or 0,
        )
        return Response({"message": "Success", "logId": log.id}, status=status.HTTP_201_CREATED)


class FarmReportCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        forbidden = _require_farm_owner(request, farm)
        if forbidden:
            return forbidden

        data = request.data or {}
        risk = data.get("risk")
        content = data.get("content")
        if not risk or not content:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        created_at = data.get("createdAt")
        date_value = parse_date(created_at) if created_at else None

        report = Report.objects.create(
            farm=farm,
            risk=risk,
            content=content,
            create_time=date_value or timezone.now().date(),
        )

        related = data.get("relatedLogIds") or []
        for log_id in related:
            ReportLog.objects.create(report=report, log_type="farm", log_id=log_id)

        return Response(
            {"message": "Success", "reportId": report.id, "farmId": farm.id},
            status=status.HTTP_201_CREATED,
        )


class FarmMapView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        forbidden = _require_farm_owner(request, farm)
        if forbidden:
            return forbidden

        map_obj = Map.objects.filter(farm=farm).first()
        if not map_obj:
            return Response({"error": "Map not found"}, status=status.HTTP_404_NOT_FOUND)

        return Response(
            {
                "farmId": farm.id,
                "map": {
                    "mapId": map_obj.id,
                    "mapData": map_obj.map_data or {},
                },
            },
            status=status.HTTP_200_OK,
        )

    def put(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        forbidden = _require_farm_owner(request, farm)
        if forbidden:
            return forbidden

        data = request.data or {}
        map_data = data.get("mapData")
        if map_data is None:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        map_obj, _ = Map.objects.get_or_create(farm=farm)
        map_obj.map_data = map_data
        map_obj.save()

        return Response({"message": "Success", "farmId": farm.id}, status=status.HTTP_200_OK)


class DashboardRealtimeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({"message": "Streaming not implemented"}, status=status.HTTP_200_OK)
