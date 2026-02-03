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

    pest = models.FloatField(default=0)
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
    """
    ERD: Farm 1:1 (farm_id를 PK로 쓰는 방식도 가능)
    Django에서는 OneToOne + 별도 PK로 관리(운영 편함)
    """
    farm = models.OneToOneField(Farm, on_delete=models.CASCADE, related_name="map")
    map_data = models.JSONField(default=dict, blank=True)
    updated_at = models.DateTimeField(auto_now=True)


class Sector(models.Model):
    farm = models.ForeignKey(Farm, on_delete=models.CASCADE, related_name="sectors")

    # 권장사항: name, row, col
    name = models.CharField(max_length=30)
    row = models.IntegerField(null=True, blank=True)
    col = models.IntegerField(null=True, blank=True)

    soil_temperature = models.FloatField(default=0)
    soil_humidity = models.FloatField(default=0)
    soil_ph = models.FloatField(default=0)
    soil_npk = models.JSONField(default=dict, blank=True)

    pest = models.FloatField(default=0)

    # 섹터 내 식물 평균값(집계)
    illumination = models.FloatField(default=0)
    temperature = models.FloatField(default=0)
    humidity = models.FloatField(default=0)
    air_temperature = models.FloatField(default=0)
    air_humidity = models.FloatField(default=0)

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


class Plant(models.Model):
    sector = models.ForeignKey(Sector, on_delete=models.CASCADE, related_name="plants")

    illumination = models.FloatField(default=0)
    temperature = models.FloatField(default=0)
    humidity = models.FloatField(default=0)

    status = models.CharField(max_length=20, default="NORMAL")  # NORMAL/ABNORMAL 등
    last_analyzed_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)


class PlantPhoto(models.Model):
    """
    delete_at: 예약 삭제 시간
    """
    STATUS_CHOICES = (
        ("NORMAL", "NORMAL"),
        ("ABNORMAL", "ABNORMAL"),
    )

    sector = models.ForeignKey(Sector, on_delete=models.CASCADE, related_name="photos")
    plant = models.ForeignKey(Plant, on_delete=models.CASCADE, related_name="photos")

    created_at = models.DateTimeField(auto_now_add=True)
    image = models.ImageField(upload_to="plant_photos/")
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="NORMAL")
    delete_at = models.DateTimeField(null=True, blank=True)
    is_checked = models.BooleanField(default=False)

    class Meta:
        indexes = [
            models.Index(fields=["sector", "-created_at"]),
            models.Index(fields=["delete_at"]),
        ]


class PhotoDetection(models.Model):
    """
    YOLO 탐지 결과 저장(사진 1장당 N개)
    bbox는 [x1,y1,x2,y2] 같은 형태를 JSON으로 저장
    """
    photo = models.ForeignKey(PlantPhoto, on_delete=models.CASCADE, related_name="detections")
    label = models.CharField(max_length=50)
    confidence = models.FloatField()
    bbox = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=["label"]),
            models.Index(fields=["photo"]),
        ]


class FarmLog(models.Model):
    farm = models.ForeignKey(Farm, on_delete=models.CASCADE, related_name="logs")
    sector = models.ForeignKey(Sector, on_delete=models.SET_NULL, null=True, blank=True, related_name="farm_logs")

    title = models.CharField(max_length=100)
    content = models.TextField(blank=True)  # ✅ 권장사항 추가
    category = models.CharField(max_length=30)
    progression_rate = models.FloatField(default=0)
    create_time = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=["farm", "-create_time"]),
            models.Index(fields=["sector", "-create_time"]),
            models.Index(fields=["category"]),
        ]


class Report(models.Model):
    farm = models.ForeignKey(Farm, on_delete=models.CASCADE, related_name="reports")
    risk = models.TextField()
    content = models.TextField()
    create_time = models.DateField(auto_now_add=True)


class ReportSummary(models.Model):
    """
    Report 1:1
    """
    report = models.OneToOneField(Report, on_delete=models.CASCADE, related_name="summary")
    content = models.TextField()


class ReportLog(models.Model):
    """
    리포트 근거 로그 연결(권장)
    - log_type: farm/robot
    - log_id: 해당 로그 테이블의 PK
    """
    LOG_TYPE_CHOICES = (("farm", "farm"), ("robot", "robot"))

    report = models.ForeignKey(Report, on_delete=models.CASCADE, related_name="report_logs")
    log_type = models.CharField(max_length=10, choices=LOG_TYPE_CHOICES)
    log_id = models.IntegerField()

    class Meta:
        indexes = [
            models.Index(fields=["report"]),
            models.Index(fields=["log_type", "log_id"]),
        ]
