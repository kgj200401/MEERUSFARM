# farms/models.py
from django.conf import settings
from django.db import models


class Farm(models.Model):
    """
    ERD: Farm
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="farms",
    )
    total_temperature = models.FloatField(default=0)
    total_humidity = models.FloatField(default=0)

    def __str__(self):
        return f"Farm#{self.id}"


class Sector(models.Model):
    """
    ERD: Sector
    """
    farm = models.ForeignKey(
        Farm,
        on_delete=models.CASCADE,
        related_name="sectors",
    )
    soil_temperature = models.FloatField(default=0)
    soil_humidity = models.FloatField(default=0)
    soil_ph = models.FloatField(default=0)  # ERD soil_pH
    soil_npk = models.CharField(max_length=50)  # ERD soil_NPK

    def __str__(self):
        return f"Sector#{self.id} (Farm#{self.farm_id})"


class Plant(models.Model):
    """
    ERD: Plant
    """
    sector = models.ForeignKey(
        Sector,
        on_delete=models.CASCADE,
        related_name="plants",
    )
    illumination = models.FloatField(default=0)
    temperature = models.FloatField(default=0)
    humidity = models.FloatField(default=0)
    status = models.CharField(max_length=20)

    def __str__(self):
        return f"Plant#{self.id} (Sector#{self.sector_id})"


class PlantPhoto(models.Model):
    """
    ERD: PlantPhoto
    """
    class PhotoStatus(models.TextChoices):
        NORMAL = "NORMAL", "NORMAL"
        ABNORMAL = "ABNORMAL", "ABNORMAL"

    plant = models.ForeignKey(
        Plant,
        on_delete=models.CASCADE,
        related_name="photos",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    image = models.ImageField(upload_to="plant_photos/")
    status = models.CharField(
        max_length=10,
        choices=PhotoStatus.choices,
        default=PhotoStatus.NORMAL,
    )

    def __str__(self):
        return f"PlantPhoto#{self.id} (Plant#{self.plant_id})"


class FarmMap(models.Model):
    """
    ERD: 지도(Map) - Farm ID가 PK로 보이는 형태(1:1)
    """
    farm = models.OneToOneField(
        Farm,
        on_delete=models.CASCADE,
        primary_key=True,
        related_name="map",
    )
    map_data = models.JSONField(null=True, blank=True)

    def __str__(self):
        return f"FarmMap(Farm#{self.farm_id})"


class Event(models.Model):
    """
    ERD: 이벤트
    """
    farm = models.ForeignKey(
        Farm,
        on_delete=models.CASCADE,
        related_name="events",
    )
    title = models.CharField(max_length=100)
    content = models.TextField()
    category = models.CharField(max_length=30)
    create_time = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Event#{self.id} (Farm#{self.farm_id})"


class Report(models.Model):
    """
    ERD: Report
    """
    farm = models.ForeignKey(
        Farm,
        on_delete=models.CASCADE,
        related_name="reports",
    )
    title = models.CharField(max_length=100)
    content = models.TextField()
    create_time = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Report#{self.id} (Farm#{self.farm_id})"


class ReportSummary(models.Model):
    """
    ERD: 리포트 3줄 요약 (Report와 1:1, Report ID가 PK로 보임)
    """
    report = models.OneToOneField(
        Report,
        on_delete=models.CASCADE,
        primary_key=True,
        related_name="summary",
    )
    content = models.TextField()

    def __str__(self):
        return f"ReportSummary(Report#{self.report_id})"


class ReportSector(models.Model):
    """
    ERD: Report_Sector
    """
    sector = models.ForeignKey(
        Sector,
        on_delete=models.CASCADE,
        related_name="sector_reports",
    )
    title = models.CharField(max_length=100)
    content = models.TextField()
    create_time = models.DateTimeField(auto_now_add=True)
    severity_score = models.FloatField(default=0)  # ERD severityScore
    priority = models.PositiveSmallIntegerField(default=0)  # ERD priority()
    detected_at = models.DateTimeField(auto_now_add=True)  # ERD detectedAt(auto_now_add=True)

    def __str__(self):
        return f"ReportSector#{self.id} (Sector#{self.sector_id})"


class ReportSectorSummary(models.Model):
    """
    ERD: 리포트 3줄 요약 (Report_Sector와 1:1, Report_Sector ID가 PK로 보임)
    """
    report_sector = models.OneToOneField(
        ReportSector,
        on_delete=models.CASCADE,
        primary_key=True,
        related_name="summary",
    )
    content = models.TextField()

    def __str__(self):
        return f"ReportSectorSummary(ReportSector#{self.report_sector_id})"
