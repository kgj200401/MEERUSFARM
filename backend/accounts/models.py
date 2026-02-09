from django.db import models
from django.utils import timezone
from django.contrib.auth.models import BaseUserManager, PermissionsMixin, AbstractBaseUser


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("email is required")
        email = self.normalize_email(email)

        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.is_active = extra_fields.get("is_active", True)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("name", "admin")
        extra_fields.setdefault("phone", "00000000000")
        extra_fields.setdefault("is_active", True)
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)

        return self.create_user(email=email, password=password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """
    ERD 반영:
    - email(unique), phone(unique), created_at, is_active
    - login은 email 기준(USERNAME_FIELD)
    """
    email = models.EmailField(max_length=100, unique=True)
    name = models.CharField(max_length=50)
    phone = models.CharField(max_length=20, unique=True)

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)  # admin 접속용

    created_at = models.DateTimeField(auto_now_add=True)
    profile_image = models.ImageField(
        upload_to="profiles/",
        null=True,
        blank=True,
    )
    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["name", "phone"]

    def __str__(self):
        return f"{self.email}"


class UserSetting(models.Model):
    """
    /api/me/alarms, /api/me/thresholds에 대응(분리 API)
    """
    user = models.OneToOneField("accounts.User", on_delete=models.CASCADE, related_name="setting")

    # 알람 ON/OFF
    battery_issue_alarm = models.BooleanField(default=True)
    obstacle_alarm = models.BooleanField(default=True)
    temperature_risk_alarm = models.BooleanField(default=True)
    humidity_risk_alarm = models.BooleanField(default=True)
    soil_moisture_low_alarm = models.BooleanField(default=True)
    all_alarm = models.BooleanField(default=True)

    # 임계치(Threshold) - JSON
    temperature_threshold = models.JSONField(default=dict, blank=True)
    humidity_threshold = models.JSONField(default=dict, blank=True)
    soil_moisture_threshold = models.JSONField(default=dict, blank=True)
    ph_threshold = models.JSONField(default=dict, blank=True)
    npk_threshold = models.JSONField(default=dict, blank=True)
    illumination_threshold = models.JSONField(default=dict, blank=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"UserSetting(user_id={self.user_id})"
