from rest_framework import serializers
from .models import Farm


class FarmCreateSerializer(serializers.ModelSerializer):
    floors = serializers.IntegerField(required=False, default=1)

    class Meta:
        model = Farm
        fields = ["address", "row", "column", "floors"]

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

    class Meta:
        model = Farm
        fields = ["farmId", "userId", "address", "row", "column", "floors", "environment"]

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
            "illumination": self._get_attr(obj, "illumination"),
            "pH": self._get_attr(obj, "ph", "pH"),
            "NPK": self._get_attr(obj, "npk", "NPK"),
            "pest": self._get_attr(obj, "pest"),
        }
