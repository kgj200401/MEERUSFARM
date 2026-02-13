from django.db import models
from django.conf import settings


class Farm(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="farms")

    name = models.CharField(max_length=100, default="", blank=True)
    total_temperature = models.FloatField(default=0)
    total_humidity = models.FloatField(default=0)
    air_temperature = models.FloatField(default=0)
    air_humidity = models.FloatField(default=0)

    address = models.CharField(max_length=100)
    row = models.IntegerField()
    column = models.IntegerField()
    floors = models.IntegerField(default=1)

    severity = models.FloatField(default=0)
    NPK = models.JSONField(default=dict, blank=True)
    pH = models.FloatField(default=0)
    illumination = models.IntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Farm(id={self.id}, name={self.name}, user={self.user_id})"


class FarmSetting(models.Model):
    farm = models.OneToOneField(Farm, on_delete=models.CASCADE, related_name="setting")

    auto_watering = models.BooleanField(default=False)
    soil_humidity_threshold = models.JSONField(default=dict, blank=True)
    soil_temperature_threshold = models.JSONField(default=dict, blank=True)

    auto_hvac = models.BooleanField(default=False)
    temperature_threshold = models.JSONField(default=dict, blank=True)

    auto_nutrient_control = models.BooleanField(default=False)
    ph_threshold = models.JSONField(default=dict, blank=True)
    npk_threshold = models.JSONField(default=dict, blank=True)

    auto_ventilation = models.BooleanField(default=False)
    humidity_threshold = models.JSONField(default=dict, blank=True)
    illumination_threshold = models.JSONField(default=dict, blank=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"FarmSetting(farm_id={self.farm_id})"


class Map(models.Model):
    farm = models.OneToOneField(Farm, on_delete=models.CASCADE, related_name="map")
    map_data = models.JSONField(default=dict, blank=True)
    updated_at = models.DateTimeField(auto_now=True)


class Sector(models.Model):
    farm = models.ForeignKey(Farm, on_delete=models.CASCADE, related_name="sectors")

    name = models.CharField(max_length=30)
    row = models.IntegerField(null=True, blank=True)
    col = models.IntegerField(null=True, blank=True)

    soil_temperature = models.FloatField(default=0)
    soil_humidity = models.FloatField(default=0)
    soil_ph = models.FloatField(default=0)
    soil_npk = models.JSONField(default=dict, blank=True)
    illumination = models.FloatField(default=0)
    air_temperature = models.FloatField(default=0)
    air_humidity = models.FloatField(default=0)
    severity = models.FloatField(default=0)

    json_url = models.URLField(max_length=500, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["farm", "name"], name="uq_sector_farm_name"),
        ]
        indexes = [
            models.Index(fields=["farm", "row", "col"]),
        ]

    def __str__(self):
        return f"Sector(id={self.id}, farm={self.farm_id}, name={self.name})"

class PlantPhoto(models.Model):
    sector = models.ForeignKey(Sector, on_delete=models.CASCADE, related_name="photos")
    time_stamp = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    origin_url = models.URLField(max_length=500, blank=True, null=True)
    seg_url = models.URLField(max_length=500, blank=True, null=True)
    box_url = models.URLField(max_length=500, blank=True, null=True)
    level = models.FloatField(null=True, blank=True)
    info_text = models.CharField(max_length=200, blank=True, default="")
    delete_at = models.DateTimeField(null=True, blank=True)
    is_checked = models.BooleanField(default=False)

    class Meta:
        indexes = [
            models.Index(fields=["sector", "-created_at"]),
            models.Index(fields=["delete_at"]),
        ]


class FarmLog(models.Model):
    farm = models.ForeignKey(Farm, on_delete=models.CASCADE, related_name="logs")
    sector = models.ForeignKey(Sector, on_delete=models.SET_NULL, null=True, blank=True, related_name="farm_logs")
    report = models.OneToOneField("reports.Report", on_delete=models.SET_NULL, null=True, blank=True, related_name="farm_log")

    title = models.CharField(max_length=100)
    content = models.TextField(blank=True)
    category = models.CharField(max_length=30)
    is_abnormal = models.BooleanField(default=False)
    progression_rate = models.FloatField(default=0)
    create_time = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=["farm", "-create_time"]),
            models.Index(fields=["sector", "-create_time"]),
            models.Index(fields=["category"]),
        ]


class PatrolSession(models.Model):
    farm = models.ForeignKey(Farm, on_delete=models.CASCADE, related_name="patrol_sessions")
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    expected_sectors = models.PositiveIntegerField(default=0)
    updated_count = models.PositiveIntegerField(default=0)
    updated_sector_ids = models.JSONField(default=list, blank=True)

    class Meta:
        indexes = [
            models.Index(fields=["farm", "-started_at"]),
            models.Index(fields=["farm", "completed_at"]),
        ]

    def __str__(self):
        return f"PatrolSession(id={self.id}, farm={self.farm_id}, completed={bool(self.completed_at)})"
