from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404

from .models import Robot
from .serializers import RobotCreateSerializer, RobotDetailSerializer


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
