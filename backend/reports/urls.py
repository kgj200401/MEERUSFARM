from django.urls import path
from . import views

urlpatterns = [
    path("farms/<int:farm_id>/reports", views.FarmReportListView.as_view(), name="farm-report-list"),
    path("reports/<int:report_id>", views.ReportDetailView.as_view(), name="report-detail"),
]