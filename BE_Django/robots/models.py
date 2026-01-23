# robots/models.py
from django.conf import settings
from django.db import models


class Robot(models.Model):
    """
    ERD: Robot
    """
    farm = models.ForeignKey(
        "farms.Farm",
        on_delete=models.CASCADE,
        related_name="robots",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="robots",
    )
    battery = models.PositiveSmallIntegerField()
    status = models.CharField(max_length=30)
    created_at = models.DateTimeField(auto_now_add=True)
    last_inspection_at = models.DateTimeField(null=True, blank=True)
    robot_mode = models.CharField(max_length=30)

    def __str__(self):
        return f"Robot#{self.id} (Farm#{self.farm_id})"


class Schedule(models.Model):
    """
    ERD: Schedule
    """
    robot = models.ForeignKey(
        Robot,
        on_delete=models.CASCADE,
        related_name="schedules",
    )
    mode = models.CharField(max_length=30)
    time = models.DateTimeField()

    def __str__(self):
        return f"Schedule#{self.id} (Robot#{self.robot_id})"
