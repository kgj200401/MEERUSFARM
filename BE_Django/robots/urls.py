from django.urls import path
from .views import RobotCreateView, RobotDetailView

urlpatterns = [
    path("robots/", RobotCreateView.as_view()),               # POST
    path("robots/<int:robot_id>/", RobotDetailView.as_view()),# GET/PATCH/DELETE
]
