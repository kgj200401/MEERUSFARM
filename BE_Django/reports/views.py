from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from farms.models import Farm # Import Farm model
from .models import Report
from .serializers import ReportSerializer

# Helper function from farms app to check user permissions
def _is_staff(user):
    return bool(getattr(user, "is_staff", False) or getattr(user, "is_superuser", False))

def _forbidden(request, owner_id):
    return not (request.user.id == owner_id or _is_staff(request.user))


class FarmReportListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, farm_id):
        farm = get_object_or_404(Farm, id=farm_id)
        
        if _forbidden(request, farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        
        reports = Report.objects.filter(farm=farm).order_by("-created_at")
        serializer = ReportSerializer(reports, many=True)
        return Response({"farmId": farm.id, "reports": serializer.data}, status=status.HTTP_200_OK)


class ReportDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, report_id):
        report = get_object_or_404(Report, id=report_id)
        
        if _forbidden(request, report.farm.user_id):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        
        serializer = ReportSerializer(report)
        return Response(serializer.data, status=status.HTTP_200_OK)