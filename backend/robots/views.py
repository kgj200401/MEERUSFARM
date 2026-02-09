from django.shortcuts import get_object_or_404
from django.utils.dateparse import parse_datetime
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from .models import Robot, Schedule, RobotSetting, RobotLog, RobotRoute
from .serializers import (
    RobotCreateSerializer,
    RobotDetailSerializer,
    RobotModeSerializer,
    ScheduleSerializer,
    RobotLogSerializer,
    RobotRouteSerializer,
    RobotSettingSerializer,
)
from farms.models import Farm

def _is_staff(user):
    return bool(getattr(user, "is_staff", False) or getattr(user, "is_superuser", False))

def _get_robot(request, robot_id: int) -> Robot:
    if _is_staff(request.user):
        return get_object_or_404(Robot, id=robot_id)
    return get_object_or_404(Robot, id=robot_id, user=request.user)


class RobotCreateView(APIView):
    http_method_names = ["post"]
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = RobotCreateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        try:
            robot = serializer.save()
        except Exception:
            return Response({"error": "SN already exists"}, status=status.HTTP_409_CONFLICT)
        return Response(
            {"message": "Success", "robotId": robot.id},
            status=status.HTTP_201_CREATED
        )


class RobotDetailView(APIView):
    http_method_names = ["get", "patch", "delete"]
    permission_classes = [IsAuthenticated]

    def get_object(self, request, robot_id: int) -> Robot:
        # 본인 소유 로봇만 접근
        return _get_robot(request, robot_id)

    def get(self, request, robot_id: int):
        robot = self.get_object(request, robot_id)
        data = RobotDetailSerializer(robot, context={"request": request}).data
        return Response(data, status=status.HTTP_200_OK)

    def patch(self, request, robot_id: int):
        robot = self.get_object(request, robot_id)
        data = request.data.copy() if hasattr(request.data, "copy") else dict(request.data or {})
        farm_id = data.get("farmId")
        if farm_id is not None:
            if request.user.is_staff or request.user.is_superuser:
                farm = get_object_or_404(Farm, id=farm_id)
            else:
                farm = get_object_or_404(Farm, id=farm_id, user=request.user)
            robot.farm = farm
            robot.save(update_fields=["farm"])
            data.pop("farmId", None)

        serializer = RobotDetailSerializer(robot, data=data, partial=True, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)

    def delete(self, request, robot_id: int):
        robot = self.get_object(request, robot_id)
        robot.delete()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class RobotFarmListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, farm_id: int):
        if request.user.is_staff or request.user.is_superuser:
            farm = get_object_or_404(Farm, id=farm_id)
        else:
            farm = get_object_or_404(Farm, id=farm_id, user=request.user)
        serializer = RobotDetailSerializer(
            farm.robots.all().order_by("id"), many=True, context={"request": request}
        )
        return Response({"farmId": farm.id, "robots": serializer.data}, status=status.HTTP_200_OK)


class RobotModeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, robot_id: int):
        robot = _get_robot(request, robot_id)
        serializer = RobotModeSerializer(robot)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request, robot_id: int):
        robot = _get_robot(request, robot_id)
        data = request.data or {}
        if "mode" in data:
            robot.mode = data.get("mode")
        if "rodotMode" in data:
            robot.rodot_mode = data.get("rodotMode")
        if "modeTime" in data:
            robot.mode_time = data.get("modeTime") or {}
        robot.save()
        serializer = RobotModeSerializer(robot)
        return Response({"message": "Success", "mode": serializer.data}, status=status.HTTP_200_OK)


class RobotScheduleView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, robot_id: int):
        robot = _get_robot(request, robot_id)
        serializer = ScheduleSerializer(robot.schedules.all().order_by("time"), many=True)
        return Response({"robotId": robot.id, "schedules": serializer.data}, status=status.HTTP_200_OK)

    def post(self, request, robot_id: int):
        robot = _get_robot(request, robot_id)
        serializer = ScheduleSerializer(data=request.data)
        if not serializer.is_valid():
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        time_value = serializer.validated_data.get("time")
        if isinstance(time_value, str):
            time_value = parse_datetime(time_value)
        if time_value is None:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        schedule = Schedule.objects.create(
            robot=robot,
            mode=serializer.validated_data.get("mode"),
            time=time_value,
            repeat_type=serializer.validated_data.get("repeat_type") or "DAILY",
        )
        out = ScheduleSerializer(schedule)
        return Response({"message": "Success", "scheduleId": schedule.id, "schedule": out.data}, status=status.HTTP_201_CREATED)


class RobotScheduleDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, robot_id: int, schedule_id: int):
        robot = _get_robot(request, robot_id)
        schedule = get_object_or_404(Schedule, id=schedule_id, robot=robot)
        schedule.delete()
        return Response({"message": "Success", "scheduleId": schedule_id}, status=status.HTTP_200_OK)


class RobotActionPauseView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, robot_id: int):
        robot = _get_robot(request, robot_id)
        robot.status = "PAUSED"
        robot.save(update_fields=["status"])
        return Response(
            {"message": "Success", "robotId": robot.id, "status": robot.status},
            status=status.HTTP_200_OK,
        )


class RobotActionReturnView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, robot_id: int):
        robot = _get_robot(request, robot_id)
        robot.status = "RETURNING"
        robot.save(update_fields=["status"])
        return Response(
            {"message": "Success", "robotId": robot.id, "status": robot.status},
            status=status.HTTP_200_OK,
        )


class RobotActionWorkView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, robot_id: int):
        robot = _get_robot(request, robot_id)
        robot.status = "WORKING"
        robot.save(update_fields=["status"])
        return Response(
            {"message": "Success", "robotId": robot.id, "status": robot.status},
            status=status.HTTP_200_OK,
        )


class RobotLogsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, robot_id: int):
        robot = _get_robot(request, robot_id)
        serializer = RobotLogSerializer(robot.logs.all().order_by("-create_time")[:200], many=True)
        return Response({"robotId": robot.id, "logs": serializer.data}, status=status.HTTP_200_OK)

    def post(self, request, robot_id: int):
        robot = _get_robot(request, robot_id)
        data = request.data or {}
        title = data.get("title")
        category = data.get("type") or data.get("category")
        if not title or not category:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        log = RobotLog.objects.create(
            robot=robot,
            title=title,
            content=data.get("content", ""),
            category=category,
            progression_rate=data.get("progressionRate", 0),
        )
        serializer = RobotLogSerializer(log)
        return Response({"message": "Success", "logId": log.id, "log": serializer.data}, status=status.HTTP_201_CREATED)


class RobotRoutesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, robot_id: int):
        robot = _get_robot(request, robot_id)
        qs = robot.routes.all().order_by("created_at")
        from_ts = request.query_params.get("from")
        to_ts = request.query_params.get("to")
        if from_ts:
            dt = parse_datetime(from_ts)
            if dt:
                qs = qs.filter(created_at__gte=dt)
        if to_ts:
            dt = parse_datetime(to_ts)
            if dt:
                qs = qs.filter(created_at__lte=dt)
        limit = request.query_params.get("limit")
        if limit:
            try:
                limit = int(limit)
                qs = qs[:limit]
            except ValueError:
                pass
        serializer = RobotRouteSerializer(qs, many=True)
        return Response({"robotId": robot.id, "routes": serializer.data}, status=status.HTTP_200_OK)


class RobotSettingsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, robot_id: int):
        robot = _get_robot(request, robot_id)
        setting, _ = RobotSetting.objects.get_or_create(robot=robot)
        serializer = RobotSettingSerializer(setting)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request, robot_id: int):
        robot = _get_robot(request, robot_id)
        setting, _ = RobotSetting.objects.get_or_create(robot=robot)
        data = request.data or {}
        if "settings" in data:
            setting.settings = data.get("settings") or {}
        if "thresholds" in data:
            setting.thresholds = data.get("thresholds") or {}
        setting.save(update_fields=["settings", "thresholds", "updated_at"])
        serializer = RobotSettingSerializer(setting)
        return Response({"message": "Success", "settings": serializer.data}, status=status.HTTP_200_OK)
