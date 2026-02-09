from rest_framework import serializers
from .models import Robot, Schedule, RobotLog, RobotRoute, RobotSetting
from farms.models import Farm


class RobotCreateSerializer(serializers.ModelSerializer):
    farmId = serializers.IntegerField(write_only=True)
    rodotMode = serializers.CharField(source="rodot_mode", required=False)
    modeTime = serializers.JSONField(source="mode_time", required=False)

    class Meta:
        model = Robot
        fields = [
            "farmId",
            "name",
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
        if request.user.is_staff or request.user.is_superuser:
            if not Farm.objects.filter(id=farm_id).exists():
                raise serializers.ValidationError("Farm not found")
        else:
            if not Farm.objects.filter(id=farm_id, user=request.user).exists():
                raise serializers.ValidationError("Farm not found")
        return farm_id

    def create(self, validated_data):
        request = self.context["request"]
        farm_id = validated_data.pop("farmId")
        if request.user.is_staff or request.user.is_superuser:
            farm = Farm.objects.get(id=farm_id)
            owner = farm.user
        else:
            farm = Farm.objects.get(id=farm_id, user=request.user)
            owner = request.user

        robot = Robot.objects.create(
            farm=farm,
            user=owner,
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
    ownerName = serializers.SerializerMethodField()
    ownerEmail = serializers.SerializerMethodField()

    class Meta:
        model = Robot
        fields = [
            "robotId",
            "farmId",
            "userId",
            "ownerName",
            "ownerEmail",
            "name",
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


class RobotModeSerializer(serializers.ModelSerializer):
    robotId = serializers.IntegerField(source="id", read_only=True)
    rodotMode = serializers.CharField(source="rodot_mode", required=False)
    modeTime = serializers.JSONField(source="mode_time", required=False)

    class Meta:
        model = Robot
        fields = ["robotId", "mode", "rodotMode", "modeTime"]


class ScheduleSerializer(serializers.ModelSerializer):
    scheduleId = serializers.IntegerField(source="id", read_only=True)
    patrolMode = serializers.CharField(source="mode")
    repeatType = serializers.CharField(source="repeat_type", required=False)

    class Meta:
        model = Schedule
        fields = ["scheduleId", "patrolMode", "time", "repeatType"]


class RobotLogSerializer(serializers.ModelSerializer):
    logId = serializers.IntegerField(source="id", read_only=True)
    type = serializers.CharField(source="category")
    progressionRate = serializers.FloatField(source="progression_rate", required=False)
    createdAt = serializers.DateTimeField(source="create_time", read_only=True)
    reportId = serializers.IntegerField(source="report_id", allow_null=True, required=False)
    isAbnormal = serializers.BooleanField(source="is_abnormal", read_only=True)

    class Meta:
        model = RobotLog
        fields = ["logId", "title", "content", "type", "progressionRate", "reportId", "isAbnormal", "createdAt"]


class RobotRouteSerializer(serializers.ModelSerializer):
    routeId = serializers.IntegerField(source="id", read_only=True)

    class Meta:
        model = RobotRoute
        fields = ["routeId", "x", "y", "z", "created_at"]


class RobotSettingSerializer(serializers.ModelSerializer):
    robotId = serializers.IntegerField(source="robot_id", read_only=True)
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True)

    class Meta:
        model = RobotSetting
        fields = ["robotId", "settings", "thresholds", "updatedAt"]
