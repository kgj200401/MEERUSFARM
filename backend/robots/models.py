from django.db import models
from django.conf import settings
from farms.models import Farm


class Robot(models.Model):
    MODE_CHOICES = (("Manual", "Manual"), ("Auto", "Auto"))

    farm = models.ForeignKey(Farm, on_delete=models.CASCADE, related_name="robots")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="robots")

    name = models.CharField(max_length=100, default="", blank=True)
    SN = models.TextField(unique=True)  # 권장: unique
    battery = models.PositiveSmallIntegerField(default=100)

    status = models.CharField(max_length=30, default="IDLE")
    mode = models.CharField(max_length=10, choices=MODE_CHOICES, default="Auto")  # ✅ 추가

    created_at = models.DateTimeField(auto_now_add=True)
    last_inspection_at = models.DateTimeField(null=True, blank=True)

    rodot_mode = models.CharField(max_length=30, default="PATROL")  # ERD 유지(오타 포함)
    mode_time = models.JSONField(default=dict, blank=True)

    def __str__(self):
        return f"Robot(id={self.id}, name={self.name}, SN={self.SN})"


class RobotSetting(models.Model):
    """
    /api/robots/{robot_id}/settingse 대응
    """
    robot = models.OneToOneField(Robot, on_delete=models.CASCADE, related_name="setting")

    settings = models.JSONField(default=dict, blank=True)
    thresholds = models.JSONField(default=dict, blank=True)
    updated_at = models.DateTimeField(auto_now=True)


class Schedule(models.Model):
    REPEAT_CHOICES = (("DAILY", "DAILY"), ("ONCE", "ONCE"))
    robot = models.ForeignKey(Robot, on_delete=models.CASCADE, related_name="schedules")
    mode = models.CharField(max_length=30)  # patrolMode 등
    time = models.DateTimeField()
    repeat_type = models.CharField(max_length=10, choices=REPEAT_CHOICES, default="DAILY")

    class Meta:
        indexes = [
            models.Index(fields=["robot", "time"]),
        ]


class RobotLog(models.Model):
    robot = models.ForeignKey(Robot, on_delete=models.CASCADE, related_name="logs")
    report = models.OneToOneField("reports.Report", on_delete=models.SET_NULL, null=True, blank=True, related_name="robot_log")

    title = models.CharField(max_length=100)
    content = models.TextField(blank=True)
    category = models.CharField(max_length=30)
    is_abnormal = models.BooleanField(default=False)
    progression_rate = models.FloatField(default=0)
    create_time = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=["robot", "-create_time"]),
            models.Index(fields=["category"]),
        ]


class RobotRoute(models.Model):
    robot = models.ForeignKey(Robot, on_delete=models.CASCADE, related_name="routes")
    x = models.FloatField()
    y = models.FloatField()
    z = models.FloatField()
    created_at = models.DateTimeField(auto_now_add=True)  # ✅ 추가

    class Meta:
        indexes = [
            models.Index(fields=["robot", "-created_at"]),
        ]
