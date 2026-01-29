from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404

from faqs.models import ChatSession, ChatMessage

def _is_staff(user):
    return bool(getattr(user, "is_staff", False) or getattr(user, "is_superuser", False))


class ChatSessionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        data = request.data or {}
        session = ChatSession.objects.create(
            user=request.user,
            title=data.get("title"),
            channel=data.get("channel") or "web",
        )
        return Response(
            {"message": "Success", "sessionId": session.id},
            status=status.HTTP_201_CREATED,
        )

    def get(self, request):
        if _is_staff(request.user):
            qs = ChatSession.objects.all().order_by("-created_at")
        else:
            qs = ChatSession.objects.filter(user=request.user).order_by("-created_at")
        page = int(request.query_params.get("page") or 1)
        size = int(request.query_params.get("size") or 20)
        offset = (page - 1) * size
        total = qs.count()
        sessions = qs[offset:offset + size]
        return Response(
            {
                "sessions": [
                    {
                        "sessionId": s.id,
                        "title": s.title,
                        "channel": s.channel,
                        "createdAt": s.created_at,
                        "endedAt": s.ended_at,
                    }
                    for s in sessions
                ],
                "page": page,
                "size": size,
                "total": total,
            },
            status=status.HTTP_200_OK,
        )

    def delete(self, request):
        data = request.data or {}
        session_id = data.get("sessionId") or request.query_params.get("sessionId")
        if not session_id:
            return Response({"error": "Invalid request"}, status=status.HTTP_400_BAD_REQUEST)

        session = get_object_or_404(ChatSession, id=session_id)
        if session.user_id != request.user.id and not _is_staff(request.user):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        session.delete()
        return Response({"message": "Success"}, status=status.HTTP_200_OK)


class ChatMessageView(APIView):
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
        user_msg = ChatMessage.objects.create(
            session=session,
            role="user",
            content=message,
        )
        assistant_msg = ChatMessage.objects.create(
            session=session,
            role="assistant",
            content="Got it. We will respond soon.",
        )

        return Response(
            {
                "message": "Success",
                "sessionId": session.id,
                "userMessage": {
                    "messageId": user_msg.id,
                    "role": user_msg.role,
                    "content": user_msg.content,
                    "createdAt": user_msg.created_at,
                },
                "assistantMessage": {
                    "messageId": assistant_msg.id,
                    "role": assistant_msg.role,
                    "content": assistant_msg.content,
                    "createdAt": assistant_msg.created_at,
                },
            },
            status=status.HTTP_200_OK,
        )

    def get(self, request):
        session_id = request.query_params.get("sessionId")
        if not session_id:
            return Response({"error": "Session not found"}, status=status.HTTP_404_NOT_FOUND)

        if _is_staff(request.user):
            session = get_object_or_404(ChatSession, id=session_id)
        else:
            session = get_object_or_404(ChatSession, id=session_id, user=request.user)
        qs = ChatMessage.objects.filter(session=session).order_by("created_at")
        page = int(request.query_params.get("page") or 1)
        size = int(request.query_params.get("size") or 50)
        offset = (page - 1) * size
        total = qs.count()
        messages = qs[offset:offset + size]

        return Response(
            {
                "sessionId": session.id,
                "messages": [
                    {
                        "messageId": m.id,
                        "role": m.role,
                        "content": m.content,
                        "createdAt": m.created_at,
                    }
                    for m in messages
                ],
                "page": page,
                "size": size,
                "total": total,
            },
            status=status.HTTP_200_OK,
        )
