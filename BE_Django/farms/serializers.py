from rest_framework import serializers
from .models import (
    Farm,
    Sector,
    Plant,
    PlantPhoto,
    PhotoDetection,
    FarmLog,
    Map,
    Report,
    ReportSummary,
    ReportLog,
    FarmSetting,
)


class FarmCreateSerializer(serializers.ModelSerializer):
    floors = serializers.IntegerField(required=False, default=1)

    class Meta:
        model = Farm
        fields = ["name", "address", "row", "column", "floors"]

    def validate_row(self, v):
        if v <= 0:
            raise serializers.ValidationError("row must be positive")
        return v

    def validate_column(self, v):
        if v <= 0:
            raise serializers.ValidationError("column must be positive")
        return v


class FarmDetailSerializer(serializers.ModelSerializer):
    farmId = serializers.IntegerField(source="id", read_only=True)
    userId = serializers.IntegerField(source="user_id", read_only=True)
    environment = serializers.SerializerMethodField()
    ownerName = serializers.SerializerMethodField()
    ownerEmail = serializers.SerializerMethodField()

    class Meta:
        model = Farm
        fields = [
            "farmId",
            "userId",
            "ownerName",
            "ownerEmail",
            "name",
            "address",
            "row",
            "column",
            "floors",
            "environment",
        ]

    def _get_attr(self, obj, *names, default=None):
        """Farm 자체 필드 or related environment 어느 쪽이든 값 꺼내기"""
        for n in names:
            if hasattr(obj, n):
                return getattr(obj, n)
        env = getattr(obj, "environment", None)
        if env:
            for n in names:
                if hasattr(env, n):
                    return getattr(env, n)
        return default

    def get_environment(self, obj):
        return {
            "totalTemperature": self._get_attr(obj, "total_temperature", "totalTemperature"),
            "totalHumidity": self._get_attr(obj, "total_humidity", "totalHumidity"),
            "airTemperature": self._get_attr(obj, "air_temperature", "airTemperature"),
            "airHumidity": self._get_attr(obj, "air_humidity", "airHumidity"),
            "illumination": self._get_attr(obj, "illumination"),
            "pH": self._get_attr(obj, "ph", "pH"),
            "NPK": self._get_attr(obj, "npk", "NPK"),
            "pest": self._get_attr(obj, "pest"),
        }

    def _is_staff(self):
        request = self.context.get("request")
        user = getattr(request, "user", None)
        return bool(getattr(user, "is_staff", False) or getattr(user, "is_superuser", False))

    def get_ownerName(self, obj):
        if not self._is_staff():
            return None
        return getattr(obj.user, "name", None)

    def get_ownerEmail(self, obj):
        if not self._is_staff():
            return None
        return getattr(obj.user, "email", None)


class SectorSerializer(serializers.ModelSerializer):
    sectorId = serializers.IntegerField(source="id", read_only=True)
    soilTemperature = serializers.FloatField(source="soil_temperature", required=False)
    soilHumidity = serializers.FloatField(source="soil_humidity", required=False)
    soilPh = serializers.FloatField(source="soil_ph", required=False)
    soilNpk = serializers.JSONField(source="soil_npk", required=False)
    airTemperature = serializers.FloatField(source="air_temperature", required=False)
    airHumidity = serializers.FloatField(source="air_humidity", required=False)
    temperature = serializers.FloatField(source="air_temperature", required=False)
    humidity = serializers.FloatField(source="air_humidity", required=False)

    class Meta:
        model = Sector
        fields = [
            "sectorId",
            "name",
            "row",
            "col",
            "soilTemperature",
            "soilHumidity",
            "soilPh",
            "soilNpk",
            "illumination",
            "temperature",
            "humidity",
            "airTemperature",
            "airHumidity",
            "pest",
        ]


class PlantSerializer(serializers.ModelSerializer):
    plantId = serializers.IntegerField(source="id", read_only=True)
    sectorId = serializers.IntegerField(source="sector_id", read_only=True)
    farmId = serializers.IntegerField(source="sector.farm_id", read_only=True)
    lastAnalyzedAt = serializers.DateTimeField(source="last_analyzed_at", allow_null=True, required=False)

    class Meta:
        model = Plant
        fields = [
            "plantId",
            "sectorId",
            "farmId",
            "illumination",
            "temperature",
            "humidity",
            "status",
            "lastAnalyzedAt",
        ]


class PhotoDetectionSerializer(serializers.ModelSerializer):
    detectionId = serializers.IntegerField(source="id", read_only=True)

    class Meta:
        model = PhotoDetection
        fields = ["detectionId", "label", "confidence", "bbox", "created_at"]


class PlantPhotoSerializer(serializers.ModelSerializer):
    photoId = serializers.IntegerField(source="id", read_only=True)
    sectorId = serializers.IntegerField(source="sector_id", read_only=True)
    plantId = serializers.IntegerField(source="plant_id", read_only=True)
    deleteAt = serializers.DateTimeField(source="delete_at", allow_null=True, required=False)
    imageUrl = serializers.SerializerMethodField()
    detections = PhotoDetectionSerializer(many=True, read_only=True)

    class Meta:
        model = PlantPhoto
        fields = [
            "photoId",
            "sectorId",
            "plantId",
            "status",
            "created_at",
            "deleteAt",
            "imageUrl",
            "is_checked",
            "detections",
        ]

    def get_imageUrl(self, obj):
        request = self.context.get("request")
        if obj.image and hasattr(obj.image, "url"):
            return request.build_absolute_uri(obj.image.url) if request else obj.image.url
        return None


class FarmLogSerializer(serializers.ModelSerializer):
    logId = serializers.IntegerField(source="id", read_only=True)
    progressionRate = serializers.FloatField(source="progression_rate", required=False)
    createdAt = serializers.DateTimeField(source="create_time", read_only=True)
    sectorId = serializers.IntegerField(source="sector_id", allow_null=True, required=False)
    type = serializers.CharField(source="category")

    class Meta:
        model = FarmLog
        fields = ["logId", "title", "content", "type", "progressionRate", "sectorId", "createdAt"]


class MapSerializer(serializers.ModelSerializer):
    mapId = serializers.IntegerField(source="id", read_only=True)
    mapData = serializers.JSONField(source="map_data")

    class Meta:
        model = Map
        fields = ["mapId", "mapData", "updated_at"]


class ReportSerializer(serializers.ModelSerializer):
    reportId = serializers.IntegerField(source="id", read_only=True)
    farmId = serializers.IntegerField(source="farm_id", read_only=True)
    createdAt = serializers.DateField(source="create_time", read_only=True)
    summary = serializers.SerializerMethodField()

    class Meta:
        model = Report
        fields = ["reportId", "farmId", "risk", "content", "createdAt", "summary"]

    def get_summary(self, obj):
        return obj.summary.content if hasattr(obj, "summary") and obj.summary else ""


class ReportSummarySerializer(serializers.ModelSerializer):
    reportId = serializers.IntegerField(source="report_id", read_only=True)

    class Meta:
        model = ReportSummary
        fields = ["reportId", "content"]


class ReportLogSerializer(serializers.ModelSerializer):
    reportId = serializers.IntegerField(source="report_id", read_only=True)

    class Meta:
        model = ReportLog
        fields = ["reportId", "log_type", "log_id"]


class FarmSettingSerializer(serializers.ModelSerializer):
    farmId = serializers.IntegerField(source="farm_id", read_only=True)

    class Meta:
        model = FarmSetting
        fields = [
            "farmId",
            "auto_watering",
            "soil_humidity_threshold",
            "soil_temperature_threshold",
            "auto_hvac",
            "temperature_threshold",
            "auto_nutrient_control",
            "ph_threshold",
            "npk_threshold",
            "auto_ventilation",
            "humidity_threshold",
            "illumination_threshold",
        ]
