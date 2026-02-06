from rest_framework import serializers
from .models import FAQ, ChatSession, ChatMessage


class FAQSerializer(serializers.ModelSerializer):
    faqId = serializers.IntegerField(source="id", read_only=True)

    class Meta:
        model = FAQ
        fields = ["faqId", "category", "question", "answer", "hits", "created_at", "updated_at"]


class ChatSessionSerializer(serializers.ModelSerializer):
    sessionId = serializers.UUIDField(source="session_id", read_only=True) # Use session_id UUIDField
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True) # Add updated_at

    class Meta:
        model = ChatSession
        fields = ["sessionId", "title", "channel", "createdAt", "updatedAt"] # Use createdAt and updatedAt


class ChatMessageSerializer(serializers.ModelSerializer):
    messageId = serializers.CharField(source="public_id", read_only=True) # Use public_id as messageId
    createdAt = serializers.DateTimeField(source="created_at", read_only=True) # Add createdAt

    class Meta:
        model = ChatMessage
        fields = ["messageId", "role", "content", "createdAt"]
