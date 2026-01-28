from django.urls import path
from .views import (
    RobotCreateView,
    RobotDetailView,
    RobotsByFarmView,
    RobotModeView,
    RobotScheduleView,
    RobotActionPauseView,
    RobotActionReturnView,
    RobotSettingsView,
    RobotRoutesView,
    RobotLogsView,
)

urlpatterns = [
    path("robots", RobotCreateView.as_view()),               # POST
    path("robot", RobotCreateView.as_view()),                # POST (alias)
    path("robots/<int:robot_id>", RobotDetailView.as_view()),# GET/PATCH/DELETE
    path("robot/<int:robot_id>", RobotDetailView.as_view()), # GET/DELETE (alias)
    path("robots/farms/<int:farm_id>", RobotsByFarmView.as_view()),  # GET
    path("robots/<int:robot_id>/mode", RobotModeView.as_view()),      # GET/PATCH
    path("robots/<int:robot_id>/schedule", RobotScheduleView.as_view()),  # GET/POST
    path("robots/<int:robot_id>/actions/pause", RobotActionPauseView.as_view()),  # POST
    path("robots/<int:robot_id>/actions/return", RobotActionReturnView.as_view()),# POST
    path("robots/<int:robot_id>/settingse", RobotSettingsView.as_view()),         # GET/PATCH
    path("robots/<int:robot_id>/routes", RobotRoutesView.as_view()),              # GET
    path("robots/<int:robot_id>/logs", RobotLogsView.as_view()),                  # GET/POST
]
