import os
import requests
import json
from dotenv import load_dotenv # Import load_dotenv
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

load_dotenv() # Load environment variables

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
LLM_API_URL = "https://gms.ssafy.io/gmsapi/api.openai.com/v1/chat/completions"
LLM_MODEL = "gpt-4o-mini"

# Helper function for LLM call
def _get_llm_response(messages_history, current_user_message, knowledge_base_context=""):
    headers = {
        "Authorization": f"Bearer {OPENAI_API_KEY}",
        "Content-Type": "application/json",
    }
    
    # Constructing messages for the LLM
    llm_messages = []
    
    # System prompt to guide the LLM
    system_prompt = (
        "You are an AI assistant specialized in smart farm management, particularly for strawberry cultivation. "
        "Provide concise, accurate, and helpful advice based on the user's questions and the provided context. "
        "If the question is beyond your scope or requires real-time sensor data not provided, clearly state that. "
        "Focus on providing solutions related to strawberry cultivation, pest management, environmental control, and farm operations. "
        "Knowledge base context: " + knowledge_base_context
    )
    llm_messages.append({"role": "system", "content": system_prompt})

    # Add historical messages
    for msg in messages_history:
        llm_messages.append({"role": msg['role'], "content": msg['content']})
        
    # Add current user message
    llm_messages.append({"role": "user", "content": current_user_message})

    payload = {
        "model": LLM_MODEL,
        "messages": llm_messages,
        "max_tokens": 500,
        "temperature": 0.7,
    }

    try:
        response = requests.post(LLM_API_URL, headers=headers, json=payload, verify=False) # verify=False for local testing with self-signed certs
        response.raise_for_status() # Raise an exception for HTTP errors
        llm_response = response.json()
        
        # Extract assistant's reply
        assistant_reply = llm_response['choices'][0]['message']['content']
        return assistant_reply
    except requests.exceptions.RequestException as e:
        print(f"LLM API request failed: {e}")
        return "죄송합니다. LLM 서비스에 문제가 발생했습니다. 다시 시도해주세요."
    except KeyError as e:
        print(f"LLM API response format error: {e}, Response: {llm_response}")
        return "죄송합니다. LLM 응답을 처리하는 데 문제가 발생했습니다."


def _is_staff(user):
    return bool(getattr(user, "is_staff", False) or getattr(user, "is_superuser", False))


# No need to prune old chat sessions automatically anymore, can be done by a separate management command
# def _prune_old_chat_sessions():
#     cutoff = timezone.now() - timedelta(days=7)
#     ChatSession.objects.filter(created_at__lt=cutoff).delete()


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
        # _prune_old_chat_sessions() # Removed as not directly related to core task
        data = request.data or {}
        session = ChatSession.objects.create(
            user=request.user,
            title=data.get("title", "New Chat"), # Default title
            channel=data.get("channel", "web"),
        )
        serializer = ChatSessionSerializer(session)
        # Use session.session_id (UUID) not session.id (integer PK)
        return Response({"message": "Success", "sessionId": str(session.session_id), "session": serializer.data}, status=status.HTTP_201_CREATED)

    def get(self, request):
        # _prune_old_chat_sessions() # Removed as not directly related to core task
        page = int(request.query_params.get("page", 1))
        size = int(request.query_params.get("size", 20))
        if _is_staff(request.user):
            # Order by created_at in descending order for latest first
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
        # Frontend now sends session_id (UUID)
        session_id = data.get("sessionId") or request.query_params.get("sessionId")
        if not session_id:
            return Response({"error": "Invalid request: sessionId missing"}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            # Look up by session_id (UUID)
            if _is_staff(request.user):
                session = get_object_or_404(ChatSession, session_id=session_id)
            else:
                session = get_object_or_404(ChatSession, session_id=session_id, user=request.user)
            session.delete()
            return Response({"message": "Success"}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)


class ChatSessionMessagesView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        data = request.data or {}
        session_id_uuid = data.get("sessionId") # This will be the UUID from frontend
        user_message_content = data.get("message")
        
        if not session_id_uuid or not user_message_content:
            return Response({"error": "Invalid request: sessionId or message missing"}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            # Find session by UUID (session_id field), not integer ID
            if _is_staff(request.user):
                session = get_object_or_404(ChatSession, session_id=session_id_uuid)
            else:
                session = get_object_or_404(ChatSession, session_id=session_id_uuid, user=request.user)
        except Exception as e:
            return Response({"error": f"Session not found or forbidden: {e}"}, status=status.HTTP_404_NOT_FOUND)

        # 1. Save User Message
        user_msg = ChatMessage.objects.create(session=session, role="user", content=user_message_content)
        user_data = ChatMessageSerializer(user_msg).data

        # 2. Get LLM Response (Synchronous for now, no polling needed from frontend after this)
        # Prepare messages history for LLM context
        messages_history = session.messages.all().order_by('created_at')
        
        # Placeholder for knowledge base context (e.g., from PDF files)
        # For this task, we will keep it simple and not integrate PDF reading yet.
        # This would require more complex logic for reading PDF content dynamically.
        knowledge_base_context = "딸기 재배 관련 스마트팜 FAQ 문서 내용..." # TODO: Integrate actual PDF parsing here if required.

        llm_assistant_reply_content = _get_llm_response(
            messages_history=[{'role': m.role, 'content': m.content} for m in messages_history], # Pass previous messages
            current_user_message=user_message_content,
            knowledge_base_context=knowledge_base_context
        )

        # 3. Save Assistant's final Response
        assistant_msg = ChatMessage.objects.create(
            session=session,
            role="assistant",
            content=llm_assistant_reply_content,
        )
        assistant_data = ChatMessageSerializer(assistant_msg).data
        
        # Update session last activity
        session.updated_at = timezone.now()
        session.save(update_fields=['updated_at'])

        return Response(
            {
                "message": "Success",
                "sessionId": str(session.session_id), # Use session.session_id (UUID)
                "userMessage": user_data,
                "assistantMessage": assistant_data,
            },
            status=status.HTTP_200_OK,
        )

    def get(self, request):
        session_id_uuid = request.query_params.get("sessionId")
        if not session_id_uuid:
            return Response({"error": "Invalid request: sessionId missing"}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            # Find session by UUID (session_id field), not integer ID
            if _is_staff(request.user):
                session = get_object_or_404(ChatSession, session_id=session_id_uuid)
            else:
                session = get_object_or_404(ChatSession, session_id=session_id_uuid, user=request.user)
        except Exception as e:
            return Response({"error": f"Session not found or forbidden: {e}"}, status=status.HTTP_404_NOT_FOUND)

        page = int(request.query_params.get("page", 1))
        size = int(request.query_params.get("size", 50))
        qs = session.messages.all().order_by("created_at")
        paginator = Paginator(qs, size)
        page_obj = paginator.get_page(page)
        messages = ChatMessageSerializer(page_obj, many=True).data
        return Response(
            {
                "sessionId": str(session.session_id), # Use session.session_id (UUID)
                "messages": messages,
                "page": page,
                "size": size,
                "total": paginator.count,
            },
            status=status.HTTP_200_OK,
        )