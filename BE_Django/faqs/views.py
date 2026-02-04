from django.core.paginator import Paginator
from django.utils import timezone
from datetime import timedelta
from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated

from .models import FAQ, ChatSession, ChatMessage
from .serializers import FAQSerializer, ChatSessionSerializer, ChatMessageSerializer

def _is_staff(user):
    return bool(getattr(user, "is_staff", False) or getattr(user, "is_superuser", False))


def _prune_old_chat_sessions():
    cutoff = timezone.now() - timedelta(days=7)
    ChatSession.objects.filter(created_at__lt=cutoff).delete()


class FAQCategoryView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, category_name):
        qs = FAQ.objects.filter(category=category_name)
        q = request.query_params.get("q")
        if q:
            qs = qs.filter(question__icontains=q)

        page = int(request.query_params.get("page", 1))
        size = int(request.query_params.get("size", 20))
        paginator = Paginator(qs.order_by("-created_at"), size)
        page_obj = paginator.get_page(page)

        faqs = FAQSerializer(page_obj, many=True).data
        return Response(
            {
                "category": category_name,
                "faqs": faqs,
                "page": page,
                "size": size,
                "total": paginator.count,
            },
            status=status.HTTP_200_OK,
        )


class FAQDetailView(APIView):
    def get_permissions(self):
        if self.request.method.lower() == "get":
            return [AllowAny()]
        return [IsAuthenticated()]

    def get(self, request, faq_id):
        faq = get_object_or_404(FAQ, id=faq_id)
        faq.hits = (faq.hits or 0) + 1
        faq.save(update_fields=["hits"])
        serializer = FAQSerializer(faq)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request, faq_id):
        faq = get_object_or_404(FAQ, id=faq_id)
        data = request.data or {}
        if "category" in data:
            faq.category = data.get("category")
        if "question" in data:
            faq.question = data.get("question")
        if "answer" in data:
            faq.answer = data.get("answer")
        faq.save()
        serializer = FAQSerializer(faq)
        return Response({"message": "Success", "faq": serializer.data}, status=status.HTTP_200_OK)


class ChatSessionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        _prune_old_chat_sessions()
        data = request.data or {}
        session = ChatSession.objects.create(
            user=request.user,
            title=data.get("title"),
            channel=data.get("channel", "web"),
        )
        serializer = ChatSessionSerializer(session)
        return Response({"message": "Success", "sessionId": session.id, "session": serializer.data}, status=status.HTTP_201_CREATED)

    def get(self, request):
        _prune_old_chat_sessions()
        page = int(request.query_params.get("page", 1))
        size = int(request.query_params.get("size", 20))
        if _is_staff(request.user):
            qs = ChatSession.objects.all().order_by("-created_at")
        else:
            qs = ChatSession.objects.filter(user=request.user).order_by("-created_at")
        paginator = Paginator(qs, size)
        page_obj = paginator.get_page(page)
        sessions = ChatSessionSerializer(page_obj, many=True).data
        return Response(
            {
                "sessions": sessions,
                "page": page,
                "size": size,
                "total": paginator.count,
            },
            status=status.HTTP_200_OK,
        )

    def delete(self, request):
        data = request.data or {}
        session_id = data.get("sessionId") or request.query_params.get("sessionId")
        if not session_id:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        if _is_staff(request.user):
            session = get_object_or_404(ChatSession, id=session_id)
        else:
            session = get_object_or_404(ChatSession, id=session_id, user=request.user)
        session.delete()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class ChatSessionMessagesView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        data = request.data or {}
        session_id = data.get("sessionId")
        message = data.get("message")
        if not session_id or not message:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        if _is_staff(request.user):
            session = get_object_or_404(ChatSession, id=session_id)
        else:
            session = get_object_or_404(ChatSession, id=session_id, user=request.user)
        user_msg = ChatMessage.objects.create(session=session, role="user", content=message)
        assistant_msg = ChatMessage.objects.create(
            session=session,
            role="assistant",
            content="요청을 처리 중입니다. 잠시만 기다려 주세요.",
        )
        user_data = ChatMessageSerializer(user_msg).data
        assistant_data = ChatMessageSerializer(assistant_msg).data
        return Response(
            {
                "message": "Success",
                "sessionId": session.id,
                "userMessage": user_data,
                "assistantMessage": assistant_data,
            },
            status=status.HTTP_200_OK,
        )

    def get(self, request):
        session_id = request.query_params.get("sessionId")
        if not session_id:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)
        if _is_staff(request.user):
            session = get_object_or_404(ChatSession, id=session_id)
        else:
            session = get_object_or_404(ChatSession, id=session_id, user=request.user)
        page = int(request.query_params.get("page", 1))
        size = int(request.query_params.get("size", 50))
        qs = session.messages.all().order_by("created_at")
        paginator = Paginator(qs, size)
        page_obj = paginator.get_page(page)
        messages = ChatMessageSerializer(page_obj, many=True).data
        return Response(
            {
                "sessionId": session.id,
                "messages": messages,
                "page": page,
                "size": size,
                "total": paginator.count,
            },
            status=status.HTTP_200_OK,
        )
