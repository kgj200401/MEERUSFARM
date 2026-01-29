from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404

from farms.models import Report, ReportSummary

def _is_staff(user):
    return bool(getattr(user, "is_staff", False) or getattr(user, "is_superuser", False))

def _require_report_owner(request, report: Report):
    if report.farm.user_id != request.user.id and not _is_staff(request.user):
        return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
    return None


class ReportDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, report_id):
        report = get_object_or_404(Report, id=report_id)
        forbidden = _require_report_owner(request, report)
        if forbidden:
            return forbidden

        return Response(
            {
                "reportId": report.id,
                "farmId": report.farm_id,
                "risk": report.risk,
                "content": report.content,
                "createdAt": report.create_time,
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request, report_id):
        report = get_object_or_404(Report, id=report_id)
        forbidden = _require_report_owner(request, report)
        if forbidden:
            return forbidden

        data = request.data or {}
        if "risk" in data:
            report.risk = data.get("risk")
        if "content" in data:
            report.content = data.get("content")
        report.save()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class ReportSummaryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, report_id):
        report = get_object_or_404(Report, id=report_id)
        forbidden = _require_report_owner(request, report)
        if forbidden:
            return forbidden

        summary = ReportSummary.objects.filter(report=report).first()
        if not summary:
            return Response({"error": "Summary not found"}, status=status.HTTP_404_NOT_FOUND)

        return Response(
            {"reportId": report.id, "summary": summary.content},
            status=status.HTTP_200_OK,
        )

    def post(self, request, report_id):
        report = get_object_or_404(Report, id=report_id)
        forbidden = _require_report_owner(request, report)
        if forbidden:
            return forbidden

        data = request.data or {}
        summary_text = data.get("summary")
        if not summary_text:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        summary, _ = ReportSummary.objects.get_or_create(report=report)
        summary.content = summary_text
        summary.save()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class WarnLogView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        # Placeholder for /api/logs/warn
        return Response({"message": "Success"}, status=status.HTTP_200_OK)
