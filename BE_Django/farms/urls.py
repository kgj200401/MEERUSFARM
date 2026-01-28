from django.urls import include, path
from . import views

farm_patterns = [
    path("", views.FarmCreateView.as_view()),  # POST
    path("<int:farm_id>", views.FarmDetailView.as_view()),  # GET/DELETE
    path("<int:farm_id>/refresh-avg", views.FarmRefreshAvgView.as_view()),  # POST
    path("<int:farm_id>/sectors", views.SectorListCreateView.as_view()),  # GET/POST
    path("<int:farm_id>/sectors/<int:sector_id>", views.SectorDetailView.as_view()),  # GET/POST (권장)
    path("<int:farm_id>/<int:sector_id>/<str:status_name>", views.SectorStatusView.as_view()),  # GET/POST
    path("<int:farm_id>/<int:sector_id>", views.SectorDetailView.as_view()),  # GET/POST (스펙)
    path("<int:farm_id>/logs", views.FarmLogView.as_view()),  # GET/POST
    path("<int:farm_id>/reports", views.FarmReportCreateView.as_view()),  # POST
    path("<int:farm_id>/map", views.FarmMapView.as_view()),  # GET/PUT
    path("<int:farm_id>/maps", views.FarmMapView.as_view()),  # GET/PUT (alias)
    path("<int:farm_id>/<str:status_name>", views.FarmStatusView.as_view()),  # GET/POST
]

urlpatterns = [
    path("farm/", include((farm_patterns, "farms"), namespace="farm")),
    path("farms/", include((farm_patterns, "farms"), namespace="farms")),

    path("sectors/<int:sector_id>/photos", views.SectorPhotoListView.as_view()),  # GET
    path("sectors/<int:sector_id>/photos/latest", views.SectorPhotoLatestView.as_view()),  # GET
    path("sectors/<int:sector_id>/refresh-avg", views.SectorRefreshAvgView.as_view()),  # POST
    path("sectors/<int:sector_id>/plants", views.PlantCreateView.as_view()),  # POST

    path("photos/<int:photo_id>", views.PhotoDetailView.as_view()),  # GET/DELETE
    path("plants/<int:plant_id>", views.PlantDetailView.as_view()),  # GET/POST/DELETE

    path("forms/<int:farm_id>/maps", views.FarmMapView.as_view()),  # GET/PUT (typo alias)
    path("dashboard/realtime", views.DashboardRealtimeView.as_view()),  # GET
]
