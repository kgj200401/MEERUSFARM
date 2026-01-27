from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from .models import Farm
from .serializers import FarmCreateSerializer, FarmDetailSerializer


class FarmCreateView(APIView):
    """
    POST /api/farms
    """
    permission_classes = [IsAuthenticated]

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
