from django.urls import include, path
from . import views

farm_patterns = [
    path("", views.FarmCreateView.as_view()),
    path("<int:farm_id>", views.FarmDetailView.as_view()),
]

urlpatterns = [
    # Legacy paths
    path("farm/", include((farm_patterns, "farms"), namespace="farm")),
    # Spec-compliant paths
    path("farms", views.FarmCreateView.as_view()),
    path("farms/<int:farm_id>", views.FarmDetailView.as_view()),
    path("farms/<int:farm_id>/refresh-avg", views.FarmRefreshAvgView.as_view()),
    path("farms/<int:farm_id>/sectors", views.FarmSectorsView.as_view()),
    path("farms/<int:farm_id>/sectors/<int:sector_id>", views.FarmSectorDetailView.as_view()),
    path("farms/<int:farm_id>/sectors/<int:sector_id>/<str:status_name>", views.FarmSectorStatusView.as_view()),
    path("farms/<int:farm_id>/logs", views.FarmLogsView.as_view()),
    path("farms/<int:farm_id>/reports", views.FarmReportsCreateView.as_view()),
    path("farms/<int:farm_id>/map", views.FarmMapView.as_view()),
    path("farms/<int:farm_id>/maps", views.FarmMapView.as_view()),
    path("farms/<int:farm_id>/<str:status_name>", views.FarmStatusView.as_view()),
    path("forms/<int:farm_id>/maps", views.FarmMapView.as_view()),
    path("reports/<int:report_id>", views.ReportDetailView.as_view()),
    path("reports/<int:report_id>/summary", views.ReportSummaryView.as_view()),
    path("sectors/<int:sector_id>/photos", views.SectorPhotosView.as_view()),
    path("sectors/<int:sector_id>/photos/latest", views.SectorPhotoLatestView.as_view()),
    path("sectors/<int:sector_id>/refresh-avg", views.SectorRefreshAvgView.as_view()),
    path("sectors/<int:sector_id>/plants", views.SectorPlantCreateView.as_view()),
    path("photos/<int:photo_id>", views.PhotoDetailView.as_view()),
    path("plants/<int:plant_id>", views.PlantView.as_view()),
    path("dashboard/realtime", views.DashboardRealtimeView.as_view()),
    path("logs/warn", views.WarningLogView.as_view()),
]
