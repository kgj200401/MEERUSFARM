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

User = get_user_model()

def issue_jwt_tokens(user):
    refresh = RefreshToken.for_user(user)
    return str(refresh.access_token), str(refresh)

class LoginView(APIView):
    permission_classes = [AllowAny]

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

        if not user.is_active:
            return Response({"error": "User is inactive"}, status=status.HTTP_403_FORBIDDEN)

        # ✅ 여기서 SimpleJWT 토큰 발급
        access, refresh = issue_jwt_tokens(user)

        # ✅ 프론트가 쓰던 포맷 유지 (accessToken/refreshToken)
        return Response(
            {
                "message": "Success",
                "accessToken": access,
                "refreshToken": refresh,
                "user": {
                    "userId": user.id,
                    "id": user.id,
                    "email": user.email,
                    "name": getattr(user, "name", None),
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

class RefreshView(APIView):
    permission_classes = [AllowAny]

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
                "id": u.id,
                "email": getattr(u, "email", None),
                "name": getattr(u, "name", None),
                "phone": getattr(u, "phone", None),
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
        simple_pw = data.get("password", None)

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

        if simple_pw and wants_pw_change:
            return Response(
                {"error": "Invalid request"},
                status=status.HTTP_400_BAD_REQUEST,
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
                elif simple_pw:
                    u.set_password(simple_pw)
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
        data = request.data or {}
        password = data.get("password")
        if password and not u.check_password(password):
            return Response(
                {"error": "Invalid password"},
                status=status.HTTP_403_FORBIDDEN,
            )
        u.is_active = False
        u.save(update_fields=["is_active"])
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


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
        return Response({"message": "Success", "userId": user.id}, status=status.HTTP_201_CREATED)


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        data = request.data or {}
        refresh_token = data.get("refreshToken") or data.get("refresh")
        if not refresh_token:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            token = RefreshToken(refresh_token)
            try:
                token.blacklist()
            except Exception:
                pass
        except Exception:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class LogoutAllView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        # SimpleJWT blacklist is optional; respond Success regardless.
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class PasswordResetRequestView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data or {}
        email = data.get("email")
        if not email:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        # Always respond same message (do not leak user existence).
        if User.objects.filter(email=email).exists():
            # Generate token for potential email sending (not returned).
            user = User.objects.get(email=email)
            token = PasswordResetTokenGenerator().make_token(user)
            _ = token

        return Response(
            {"message": "If the account exists, an email has been sent."},
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data or {}
        uid = data.get("uid")
        token = data.get("token")
        new_password = data.get("newPassword")

        if not uid or not token or not new_password:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        if len(new_password) < 8:
            return Response({"error": "Invalid password"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(id=user_id)
        except Exception:
            return Response({"error": "Invalid token"}, status=status.HTTP_400_BAD_REQUEST)

        if not PasswordResetTokenGenerator().check_token(user, token):
            return Response({"error": "Invalid token"}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(new_password)
        user.save(update_fields=["password"])
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


def _get_or_create_setting(user):
    from .models import UserSetting

    setting, _ = UserSetting.objects.get_or_create(user=user)
    return setting


class MeAlarmsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        setting = _get_or_create_setting(request.user)
        return Response(
            {
                "userId": request.user.id,
                "alarms": {
                    "all": setting.all_alarm,
                    "batteryIssue": setting.battery_issue_alarm,
                    "obstacle": setting.obstacle_alarm,
                    "temperatureRisk": setting.temperature_risk_alarm,
                    "humidityRisk": setting.humidity_risk_alarm,
                    "soilMoistureLow": setting.soil_moisture_low_alarm,
                },
                "updatedAt": setting.updated_at,
            },
            status=status.HTTP_200_OK,
        )

    def patch(self, request):
        setting = _get_or_create_setting(request.user)
        data = request.data or {}

        if "all" in data:
            setting.all_alarm = bool(data.get("all"))
        if "batteryIssue" in data:
            setting.battery_issue_alarm = bool(data.get("batteryIssue"))
        if "obstacle" in data:
            setting.obstacle_alarm = bool(data.get("obstacle"))
        if "temperatureRisk" in data:
            setting.temperature_risk_alarm = bool(data.get("temperatureRisk"))
        if "humidityRisk" in data:
            setting.humidity_risk_alarm = bool(data.get("humidityRisk"))
        if "soilMoistureLow" in data:
            setting.soil_moisture_low_alarm = bool(data.get("soilMoistureLow"))

        setting.save()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class MeThresholdsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        setting = _get_or_create_setting(request.user)
        return Response(
            {
                "userId": request.user.id,
                "thresholds": {
                    "temperature": setting.temperature_threshold or {},
                    "humidity": setting.humidity_threshold or {},
                    "soilMoisture": setting.soil_moisture_threshold or {},
                    "ph": setting.ph_threshold or {},
                    "npk": setting.npk_threshold or {},
                },
                "updatedAt": setting.updated_at,
            },
            status=status.HTTP_200_OK,
        )

    def patch(self, request):
        setting = _get_or_create_setting(request.user)
        data = request.data or {}

        if "temperature" in data:
            setting.temperature_threshold = data.get("temperature") or {}
        if "humidity" in data:
            setting.humidity_threshold = data.get("humidity") or {}
        if "soilMoisture" in data:
            setting.soil_moisture_threshold = data.get("soilMoisture") or {}
        if "ph" in data:
            setting.ph_threshold = data.get("ph") or {}
        if "npk" in data:
            setting.npk_threshold = data.get("npk") or {}

        setting.save()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)
