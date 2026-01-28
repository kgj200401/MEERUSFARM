from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from django.utils.dateparse import parse_datetime
from django.utils import timezone

from .models import Robot, RobotSetting, Schedule, RobotLog, RobotRoute
from .serializers import RobotCreateSerializer, RobotDetailSerializer
from farms.models import Farm


class RobotCreateView(APIView):
    http_method_names = ["post"]
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = RobotCreateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        robot = serializer.save()
        return Response(
            {"message": "Success", "robotId": robot.id},
            status=status.HTTP_201_CREATED
        )


class RobotDetailView(APIView):
    http_method_names = ["get", "patch", "delete"]
    permission_classes = [IsAuthenticated]

    def get_object(self, request, robot_id: int) -> Robot:
        # 본인 소유 로봇만 접근
        return get_object_or_404(Robot, id=robot_id, user=request.user)

    def get(self, request, robot_id: int):
        robot = self.get_object(request, robot_id)
        data = RobotDetailSerializer(robot).data
        return Response(data, status=status.HTTP_200_OK)

    def patch(self, request, robot_id: int):
        robot = self.get_object(request, robot_id)
        serializer = RobotDetailSerializer(robot, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)

    def delete(self, request, robot_id: int):
        robot = self.get_object(request, robot_id)
        robot.delete()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class RobotsByFarmView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, farm_id: int):
        farm = get_object_or_404(Farm, id=farm_id, user=request.user)
        robots = Robot.objects.filter(farm=farm, user=request.user).order_by("id")
        return Response(
            {
                "farmId": farm.id,
                "robots": [
                    {
                        "robotId": r.id,
                        "SN": r.SN,
                        "battery": r.battery,
                        "status": r.status,
                        "mode": r.mode,
                        "rodotMode": r.rodot_mode,
                        "lastInspectionAt": r.last_inspection_at,
                    }
                    for r in robots
                ],
            },
            status=status.HTTP_200_OK,
        )


class RobotModeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, robot_id: int):
        robot = get_object_or_404(Robot, id=robot_id, user=request.user)
        return Response(
            {
                "robotId": robot.id,
                "mode": robot.mode,
                "rodotMode": robot.rodot_mode,
                "modeTime": robot.mode_time or {},
            },
            status=status.HTTP_200_OK,
        )

    def patch(self, request, robot_id: int):
        robot = get_object_or_404(Robot, id=robot_id, user=request.user)
        data = request.data or {}
        mode = data.get("mode")
        rodot_mode = data.get("rodotMode")
        mode_time = data.get("modeTime")

        if mode and mode not in ("Manual", "Auto"):
            return Response({"error": "Invalid mode"}, status=status.HTTP_400_BAD_REQUEST)

        if mode:
            robot.mode = mode
        if rodot_mode is not None:
            robot.rodot_mode = rodot_mode
        if mode_time is not None:
            robot.mode_time = mode_time
        robot.save()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class RobotScheduleView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, robot_id: int):
        robot = get_object_or_404(Robot, id=robot_id, user=request.user)
        schedules = Schedule.objects.filter(robot=robot).order_by("time")
        return Response(
            {
                "robotId": robot.id,
                "schedules": [
                    {
                        "scheduleId": s.id,
                        "patrolMode": s.mode,
                        "time": s.time,
                    }
                    for s in schedules
                ],
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request, robot_id: int):
        robot = get_object_or_404(Robot, id=robot_id, user=request.user)
        data = request.data or {}
        patrol_mode = data.get("patrolMode")
        time_str = data.get("time")
        if not patrol_mode or not time_str:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        dt = parse_datetime(time_str)
        if not dt:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        schedule = Schedule.objects.create(robot=robot, mode=patrol_mode, time=dt)
        return Response(
            {"message": "Success", "scheduleId": schedule.id},
            status=status.HTTP_201_CREATED,
        )


class RobotActionPauseView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, robot_id: int):
        robot = get_object_or_404(Robot, id=robot_id, user=request.user)
        robot.status = "PAUSED"
        robot.save(update_fields=["status"])
        return Response(
            {"message": "Success", "robotId": robot.id, "status": robot.status},
            status=status.HTTP_200_OK,
        )


class RobotActionReturnView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, robot_id: int):
        robot = get_object_or_404(Robot, id=robot_id, user=request.user)
        robot.status = "RETURNING"
        robot.save(update_fields=["status"])
        return Response(
            {"message": "Success", "robotId": robot.id, "status": robot.status},
            status=status.HTTP_200_OK,
        )


class RobotSettingsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, robot_id: int):
        robot = get_object_or_404(Robot, id=robot_id, user=request.user)
        setting, _ = RobotSetting.objects.get_or_create(robot=robot)
        return Response(
            {
                "robotId": robot.id,
                "settings": setting.settings or {},
                "thresholds": setting.thresholds or {},
                "updatedAt": setting.updated_at,
            },
            status=status.HTTP_200_OK,
        )

    def patch(self, request, robot_id: int):
        robot = get_object_or_404(Robot, id=robot_id, user=request.user)
        setting, _ = RobotSetting.objects.get_or_create(robot=robot)
        data = request.data or {}
        if "settings" in data:
            setting.settings = data.get("settings") or {}
        if "thresholds" in data:
            setting.thresholds = data.get("thresholds") or {}
        setting.save()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class RobotRoutesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, robot_id: int):
        robot = get_object_or_404(Robot, id=robot_id, user=request.user)
        qs = RobotRoute.objects.filter(robot=robot).order_by("created_at")
        from_q = request.query_params.get("from")
        to_q = request.query_params.get("to")
        limit = int(request.query_params.get("limit") or 1000)

        if from_q:
            dt = parse_datetime(from_q)
            if dt:
                qs = qs.filter(created_at__gte=dt)
        if to_q:
            dt = parse_datetime(to_q)
            if dt:
                qs = qs.filter(created_at__lte=dt)

        qs = qs[:limit]
        return Response(
            {
                "robotId": robot.id,
                "routes": [
                    {
                        "routeId": r.id,
                        "x": r.x,
                        "y": r.y,
                        "z": r.z,
                        "createdAt": r.created_at,
                    }
                    for r in qs
                ],
            },
            status=status.HTTP_200_OK,
        )


class RobotLogsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, robot_id: int):
        robot = get_object_or_404(Robot, id=robot_id, user=request.user)
        qs = RobotLog.objects.filter(robot=robot).order_by("-create_time")
        category = request.query_params.get("category")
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
                "robotId": robot.id,
                "logs": [
                    {
                        "logId": l.id,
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

    def post(self, request, robot_id: int):
        robot = get_object_or_404(Robot, id=robot_id, user=request.user)
        data = request.data or {}
        title = data.get("title")
        category = data.get("category")
        if not title or not category:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        log = RobotLog.objects.create(
            robot=robot,
            title=title,
            category=category,
            content=data.get("content") or "",
            progression_rate=data.get("progressionRate") or 0,
        )
        return Response(
            {"message": "Success", "logId": log.id},
            status=status.HTTP_201_CREATED,
        )
