from django.urls import include, path
from . import views

farm_patterns = [
    path("", views.FarmCreateView.as_view()),               # POST
    path("<int:robot_id>", views.FarmDetailView.as_view()),# GET/PATCH/DELETE
    # path("<int:farm_id>/<str:statusname>", FarmStatusUpdateView.as_view()), # PATCH
]

sector_patterns = [
]

urlpatterns = [
    path("farm/", include((farm_patterns, "farms"), namespace="farm")),
    # path("sector/", include((sector_patterns, "farms"), namespace="sector")),
]