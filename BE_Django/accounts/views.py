from django.contrib.auth import authenticate
from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.permissions import IsAuthenticated

User = get_user_model()

class LoginView(APIView):
    http_method_names = ["post"]
    permission_classes = [AllowAny]

    def post(self, request):
        email = (request.data.get("email") or "").strip().lower()
        password = request.data.get("password") or ""

        if not email or not password:
            return Response(
                {"error": "Invalid request"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # email 기반 인증
        user = authenticate(request, email=email, password=password)

        if user is None:
            return Response(
                {"error": "Invalid credentials"},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not user.is_active:
            return Response(
                {"error": "User is inactive"},
                status=status.HTTP_403_FORBIDDEN,
            )

        refresh = RefreshToken.for_user(user)

        return Response(
            {
                "message": "Success",
                "accessToken": str(refresh.access_token),
                "refreshToken": str(refresh),
                "user": {
                    "userId": user.id,
                    "email": user.email,
                    "name": user.name,
                    "phone": getattr(user, "phone", None),
                },
            },
            status=status.HTTP_200_OK,
        )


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

            # 프론트가 보내는 키랑 맞추기 (너가 올린 백엔드 기준)
            current_pw = data.get("currentPassword", None)
            new_pw = data.get("newPassword", None)

            # ✅ 파일은 request.FILES에서 꺼내는 게 확실함
            profile_image = request.FILES.get("profile_image")  # 프론트 FormData 키와 동일해야 함

            wants_pw_change = (current_pw is not None) or (new_pw is not None)
            if wants_pw_change:
                if not current_pw or not new_pw:
                    return Response({"error": "currentPassword and newPassword are required"},
                                    status=status.HTTP_400_BAD_REQUEST)

                if not u.check_password(current_pw):
                    return Response({"error": "Invalid password"},
                                    status=status.HTTP_403_FORBIDDEN)

            update_fields = []

            if name is not None:
                u.name = name
                update_fields.append("name")

            if phone is not None:
                u.phone = phone
                update_fields.append("phone")

            # ✅ 프로필 이미지 저장(파일 저장 + DB에는 경로 저장)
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
                return Response({"error": "Phone already exists"},
                                status=status.HTTP_400_BAD_REQUEST)

            # ✅ 프론트가 바로 반영할 수 있게 user + 이미지 URL 반환(권장)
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
                        "email": u.email,
                        "name": u.name,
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