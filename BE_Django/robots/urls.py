from django.urls import path
from .views import (
    RobotCreateView,
    RobotDetailView,
    RobotFarmListView,
    RobotModeView,
    RobotScheduleView,
    RobotScheduleDetailView,
    RobotActionPauseView,
    RobotActionReturnView,
    RobotActionWorkView,
    RobotLogsView,
    RobotRoutesView,
    RobotSettingsView,
)

urlpatterns = [
    path("robots", RobotCreateView.as_view()),
    path("robots/<int:robot_id>", RobotDetailView.as_view()),
    path("robots/farms/<int:farm_id>", RobotFarmListView.as_view()),
    path("robots/<int:robot_id>/mode", RobotModeView.as_view()),
    path("robots/<int:robot_id>/schedule", RobotScheduleView.as_view()),
    path("robots/<int:robot_id>/schedule/<int:schedule_id>", RobotScheduleDetailView.as_view()),
    path("robots/<int:robot_id>/actions/pause", RobotActionPauseView.as_view()),
    path("robots/<int:robot_id>/actions/return", RobotActionReturnView.as_view()),
    path("robots/<int:robot_id>/actions/work", RobotActionWorkView.as_view()),
    path("robots/<int:robot_id>/logs", RobotLogsView.as_view()),
    path("robots/<int:robot_id>/routes", RobotRoutesView.as_view()),
    path("robots/<int:robot_id>/settingse", RobotSettingsView.as_view()),
]
