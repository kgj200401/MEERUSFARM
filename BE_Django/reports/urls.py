from django.urls import path
from . import views

urlpatterns = [
    path("reports/<int:report_id>", views.ReportDetailView.as_view()),  # GET/POST
    path("reports/<int:report_id>/summary", views.ReportSummaryView.as_view()),  # GET/POST
    path("logs/warn", views.WarnLogView.as_view()),  # POST
]
