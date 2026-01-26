from django.contrib.auth import authenticate
from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.contrib.auth.hashers import check_password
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