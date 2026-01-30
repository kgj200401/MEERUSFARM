from django.contrib.auth import authenticate
from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.contrib.auth.hashers import check_password
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.utils.http import urlsafe_base64_decode
from django.utils.encoding import force_str
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.permissions import IsAuthenticated
from .models import UserSetting
from .serializers import MeAlarmsSerializer, MeThresholdsSerializer

User = get_user_model()

def issue_jwt_tokens(user):
    refresh = RefreshToken.for_user(user)
    return str(refresh.access_token), str(refresh)

def _default_thresholds():
    def _range_from_mid(mid):
        return {"min": round(mid * 0.95, 3), "max": round(mid * 1.05, 3), "mid": mid}

    return {
        "temperature_threshold": {"min": 20, "max": 25, "mid": 22.5},
        "humidity_threshold": {"min": 40, "max": 60, "mid": 50},
        "ph_threshold": {"min": 7.5, "max": 8.5, "mid": 8.0},
        "illumination_threshold": {"min": 500, "max": 600, "mid": 550},
        "npk_threshold": {
            "n": _range_from_mid(59.5),
            "p": _range_from_mid(14.3),
            "k": _range_from_mid(26.2),
        },
    }

class LoginView(APIView):
    def post(self, request):
        data = request.data or {}
        email = data.get("email")
        password = data.get("password")

        if not email or not password:
            return Response({"error": "email and password are required"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response({"error": "Invalid credentials"}, status=status.HTTP_401_UNAUTHORIZED)

        if not user.check_password(password):
            return Response({"error": "Invalid credentials"}, status=status.HTTP_401_UNAUTHORIZED)

        # ✅ 여기서 SimpleJWT 토큰 발급
        access, refresh = issue_jwt_tokens(user)

        # ✅ 프론트가 쓰던 포맷 유지 (accessToken/refreshToken)
        return Response(
            {
                "message": "Success",
                "accessToken": access,
                "refreshToken": refresh,
                "user": {
                    "id": user.id,
                    "email": user.email,
                    "name": getattr(user, "name", None),
                    "is_staff": getattr(user, "is_staff", False),
                    "date_joined": getattr(user, "date_joined", None),
                    "profile_image": (
                        request.build_absolute_uri(user.profile_image.url)
                        if getattr(user, "profile_image", None)
                        else None
                    ),
                },
            },
            status=status.HTTP_200_OK,
        )

class SignupView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data or {}
        email = data.get("email")
        password = data.get("password")
        name = data.get("name")
        phone = data.get("phone")

        if not email or not password or not name or not phone:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(email=email).exists():
            return Response({"error": "Email already exists"}, status=status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(phone=phone).exists():
            return Response({"error": "Phone already exists"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            validate_password(password)
        except ValidationError:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.create_user(email=email, password=password, name=name, phone=phone)
        UserSetting.objects.create(user=user, **_default_thresholds())
        return Response({"message": "Success", "userId": user.id}, status=status.HTTP_201_CREATED)


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        data = request.data or {}
        refresh_token = data.get("refreshToken")
        if not refresh_token:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        try:
            RefreshToken(refresh_token)
        except Exception:
            return Response({"error": "Unauthorized"}, status=status.HTTP_401_UNAUTHORIZED)
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class LogoutAllView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class PasswordResetRequestAPI(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data or {}
        email = data.get("email")
        if not email:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        # Always return success to avoid user enumeration.
        return Response(
            {"message": "If the account exists, an email has been sent."},
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmAPI(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data or {}
        uid = data.get("uid")
        token = data.get("token")
        new_password = data.get("newPassword")

        if not uid or not token or not new_password:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(id=user_id)
        except Exception:
            return Response({"error": "Invalid token"}, status=status.HTTP_400_BAD_REQUEST)

        generator = PasswordResetTokenGenerator()
        if not generator.check_token(user, token):
            return Response({"error": "Invalid token"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            validate_password(new_password, user=user)
        except ValidationError:
            return Response({"error": "Invalid password"}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(new_password)
        user.save(update_fields=["password"])
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class RefreshView(APIView):
    def post(self, request):
        data = request.data or {}
        refresh_token = data.get("refreshToken") or data.get("refresh")

        if not refresh_token:
            return Response({"error": "refreshToken is required"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            refresh = RefreshToken(refresh_token)
            access = str(refresh.access_token)
        except Exception:
            return Response({"error": "Invalid refresh token"}, status=status.HTTP_401_UNAUTHORIZED)

        return Response({"accessToken": access}, status=status.HTTP_200_OK)


def _get_any(data, *keys, default=None):
    """data에서 여러 후보 키 중 먼저 나오는 값을 반환"""
    for k in keys:
        if k in data:
            return data.get(k)
    return default

class MeView(APIView):
    """
    GET  /api/me        : 내 프로필 조회
    PATCH /api/me       : name/phone 수정 + 비밀번호 변경(currentPassword/newPassword)
    DELETE /api/me      : 회원탈퇴(비활성화)
    """
    http_method_names = ["get", "patch", "delete"]
    permission_classes = [IsAuthenticated]
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    def get(self, request):
        u = request.user
        return Response(
            {
                "userId": u.id,
                "email": getattr(u, "email", None),
                "name": getattr(u, "name", None),
                "phone": getattr(u, "phone", None),
                "is_staff": getattr(u, "is_staff", False),
                "createdAt": getattr(u, "created_at", None),
            },
            status=status.HTTP_200_OK,
        )

    def patch(self, request):
        u = request.user
        data = request.data or {}

        name = data.get("name", None)
        phone = data.get("phone", None)

        current_pw = data.get("currentPassword", None)
        new_pw = data.get("newPassword", None)

        # ✅ 파일은 여기서 받는 게 확실
        profile_image = request.FILES.get("profile_image")

        # 비밀번호 변경 요청인지 체크
        wants_pw_change = (current_pw is not None) or (new_pw is not None)
        if wants_pw_change:
            if not current_pw or not new_pw:
                return Response(
                    {"error": "currentPassword and newPassword are required"},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if not u.check_password(current_pw):
                return Response(
                    {"error": "Invalid password"},
                    status=status.HTTP_403_FORBIDDEN,
                )

        update_fields = []

        if name is not None:
            u.name = name
            update_fields.append("name")

        if phone is not None:
            u.phone = phone
            update_fields.append("phone")

        # ✅ 프로필 이미지 저장 (DB에는 경로가 저장됨)
        if profile_image is not None:
            u.profile_image = profile_image
            update_fields.append("profile_image")

        try:
            with transaction.atomic():
                if wants_pw_change:
                    u.set_password(new_pw)
                    update_fields.append("password")

                if update_fields:
                    u.save(update_fields=update_fields)

        except IntegrityError:
            return Response(
                {"error": "Phone already exists"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ✅ 프론트가 바로 반영할 수 있게 이미지 URL 포함해서 user 반환
        img_url = None
        if getattr(u, "profile_image", None):
            try:
                img_url = request.build_absolute_uri(u.profile_image.url)
            except Exception:
                img_url = None

        return Response(
            {
                "message": "Success",
                "user": {
                    "id": u.id,
                    "email": getattr(u, "email", None),
                    "name": getattr(u, "name", None),
                    "phone": getattr(u, "phone", None),
                    "date_joined": getattr(u, "date_joined", None),
                    "profile_image": img_url,
                },
            },
            status=status.HTTP_200_OK,
        )

    def delete(self, request):
        """
        회원탈퇴: 실제 삭제 대신 비활성화 권장
        """
        u = request.user
        u.is_active = False
        u.save(update_fields=["is_active"])
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class MeAlarmsView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_setting(self, user):
        setting, _ = UserSetting.objects.get_or_create(user=user)
        return setting

    def get(self, request):
        setting = self._get_setting(request.user)
        data = MeAlarmsSerializer(setting).data
        return Response(
            {
                "userId": request.user.id,
                "alarms": data["alarms"],
                "updatedAt": data["updated_at"],
            },
            status=status.HTTP_200_OK,
        )

    def patch(self, request):
        setting = self._get_setting(request.user)
        data = request.data or {}
        mapping = {
            "all": "all_alarm",
            "batteryIssue": "battery_issue_alarm",
            "obstacle": "obstacle_alarm",
            "temperatureRisk": "temperature_risk_alarm",
            "humidityRisk": "humidity_risk_alarm",
            "soilMoistureLow": "soil_moisture_low_alarm",
        }
        update_fields = []
        for key, field in mapping.items():
            if key in data:
                setattr(setting, field, bool(data.get(key)))
                update_fields.append(field)
        if update_fields:
            setting.save(update_fields=update_fields + ["updated_at"])
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class MeThresholdsView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_setting(self, user):
        setting, created = UserSetting.objects.get_or_create(user=user)
        if created:
            defaults = _default_thresholds()
            for k, v in defaults.items():
                setattr(setting, k, v)
            setting.save(update_fields=list(defaults.keys()) + ["updated_at"])
        return setting

    def get(self, request):
        setting = self._get_setting(request.user)
        data = MeThresholdsSerializer(setting).data
        return Response(
            {
                "userId": request.user.id,
                "thresholds": data["thresholds"],
                "updatedAt": data["updated_at"],
            },
            status=status.HTTP_200_OK,
        )

    def patch(self, request):
        setting = self._get_setting(request.user)
        data = request.data or {}
        mapping = {
            "temperature": "temperature_threshold",
            "humidity": "humidity_threshold",
            "soilMoisture": "soil_moisture_threshold",
            "ph": "ph_threshold",
            "npk": "npk_threshold",
            "illumination": "illumination_threshold",
        }

        def _range_from_mid(mid):
            return {"min": round(mid * 0.95, 3), "max": round(mid * 1.05, 3), "mid": mid}

        def _range_from_minmax(min_val, max_val):
            min_f = float(min_val)
            max_f = float(max_val)
            mid = (min_f + max_f) / 2
            return {"min": min_f, "max": max_f, "mid": mid}

        update_fields = []
        for key, field in mapping.items():
            if key not in data:
                continue
            value = data.get(key) or {}
            if key == "npk":
                if isinstance(value, dict) and all(k in value for k in ["n", "p", "k"]):
                    value = {
                        "n": _range_from_mid(float(value.get("n"))),
                        "p": _range_from_mid(float(value.get("p"))),
                        "k": _range_from_mid(float(value.get("k"))),
                    }
            else:
                if isinstance(value, dict) and "mid" in value:
                    value = _range_from_mid(float(value.get("mid")))
                elif isinstance(value, dict) and "min" in value and "max" in value:
                    # keep provided min/max (no ±5% adjustment)
                    value = _range_from_minmax(value.get("min"), value.get("max"))
            setattr(setting, field, value)
            update_fields.append(field)
        if update_fields:
            setting.save(update_fields=update_fields + ["updated_at"])
        return Response({"message": "Success"}, status=status.HTTP_200_OK)
