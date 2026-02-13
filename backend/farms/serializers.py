from rest_framework import serializers
from .models import (
    Farm,
    Sector,
    PlantPhoto,
    FarmLog,
    Map,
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
            "severity": self._get_attr(obj, "severity", "pest"),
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
    severity = serializers.FloatField(required=False)
    jsonUrl = serializers.CharField(source="json_url", required=False, allow_null=True)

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
            "severity",
            "jsonUrl",
        ]


class SectorJsonUrlSerializer(serializers.Serializer):
    jsonUrl = serializers.URLField(max_length=500)


class PlantPhotoSerializer(serializers.ModelSerializer):
    photoId = serializers.IntegerField(source="id", read_only=True)
    sectorId = serializers.IntegerField(source="sector_id", read_only=True)
    timeStamp = serializers.DateTimeField(source="time_stamp", allow_null=True, required=False)
    deleteAt = serializers.DateTimeField(source="delete_at", allow_null=True, required=False)
    originUrl = serializers.CharField(source="origin_url", allow_null=True, required=False)
    segUrl = serializers.CharField(source="seg_url", allow_null=True, required=False)
    boxUrl = serializers.CharField(source="box_url", allow_null=True, required=False)
    infoText = serializers.CharField(source="info_text", allow_null=True, required=False)
    level = serializers.FloatField(allow_null=True, required=False)

    class Meta:
        model = PlantPhoto
        fields = [
            "photoId",
            "sectorId",
            "timeStamp",
            "level",
            "created_at",
            "deleteAt",
            "originUrl",
            "segUrl",
            "boxUrl",
            "infoText",
            "is_checked",
        ]


class FarmLogSerializer(serializers.ModelSerializer):
    logId = serializers.IntegerField(source="id", read_only=True)
    progressionRate = serializers.FloatField(source="progression_rate", required=False)
    createdAt = serializers.DateTimeField(source="create_time", read_only=True)
    sectorId = serializers.IntegerField(source="sector_id", allow_null=True, required=False)
    type = serializers.CharField(source="category")
    reportId = serializers.IntegerField(source="report_id", allow_null=True, required=False)
    isAbnormal = serializers.BooleanField(source="is_abnormal", read_only=True)

    class Meta:
        model = FarmLog
        fields = ["logId", "title", "content", "type", "progressionRate", "sectorId", "reportId", "isAbnormal", "createdAt"]


class MapSerializer(serializers.ModelSerializer):
    mapId = serializers.IntegerField(source="id", read_only=True)
    mapData = serializers.JSONField(source="map_data")

    class Meta:
        model = Map
        fields = ["mapId", "mapData", "updated_at"]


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
