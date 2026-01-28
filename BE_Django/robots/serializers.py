from rest_framework import serializers
from .models import Robot
from farms.models import Farm


class RobotCreateSerializer(serializers.ModelSerializer):
    farmId = serializers.IntegerField(write_only=True)
    rodotMode = serializers.CharField(source="rodot_mode", required=False)
    modeTime = serializers.JSONField(source="mode_time", required=False)

    class Meta:
        model = Robot
        fields = [
            "farmId",
            "SN",
            "battery",
            "status",
            "mode",
            "last_inspection_at",
            "rodot_mode",
            "mode_time",
            "rodotMode",
            "modeTime",
        ]

    def validate_farmId(self, farm_id: int):
        request = self.context["request"]
        if not Farm.objects.filter(id=farm_id, user=request.user).exists():
            raise serializers.ValidationError("Farm not found")
        return farm_id

    def create(self, validated_data):
        request = self.context["request"]
        farm_id = validated_data.pop("farmId")
        farm = Farm.objects.get(id=farm_id, user=request.user)

        robot = Robot.objects.create(
            farm=farm,
            user=request.user,
            **validated_data
        )
        return robot


class RobotDetailSerializer(serializers.ModelSerializer):
    robotId = serializers.IntegerField(source="id", read_only=True)
    farmId = serializers.IntegerField(source="farm_id", read_only=True)
    userId = serializers.IntegerField(source="user_id", read_only=True)
    lastInspectionAt = serializers.DateTimeField(source="last_inspection_at", allow_null=True, required=False)
    rodotMode = serializers.CharField(source="rodot_mode", required=False)
    modeTime = serializers.JSONField(source="mode_time", required=False)
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = Robot
        fields = [
            "robotId",
            "farmId",
            "userId",
            "SN",
            "battery",
            "status",
            "mode",
            "lastInspectionAt",
            "rodotMode",
            "modeTime",
            "createdAt",
        ]
        read_only_fields = ["robotId", "farmId", "createdAt"]
