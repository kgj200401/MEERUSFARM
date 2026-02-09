from rest_framework import serializers
from .models import Report

class ReportSerializer(serializers.ModelSerializer):
    reportId = serializers.IntegerField(source="id", read_only=True)
    farmId = serializers.IntegerField(source="farm_id", read_only=True)
    createdAt = serializers.DateTimeField(source="created_at", read_only=True) # created_at 필드 사용

    class Meta:
        model = Report
        fields = [
            "reportId",
            "farmId",
            "current_situation",
            "recommended_actions",
            "summary_report",
            "three_line_summary",
            "risk_level",
            "createdAt",
        ]
