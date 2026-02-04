from rest_framework import serializers
from .models import FAQ, ChatSession, ChatMessage


class FAQSerializer(serializers.ModelSerializer):
    faqId = serializers.IntegerField(source="id", read_only=True)

    class Meta:
        model = FAQ
        fields = ["faqId", "category", "question", "answer", "hits", "created_at", "updated_at"]


class ChatSessionSerializer(serializers.ModelSerializer):
    sessionId = serializers.IntegerField(source="id", read_only=True)

    class Meta:
        model = ChatSession
        fields = ["sessionId", "title", "channel", "created_at", "ended_at"]


class ChatMessageSerializer(serializers.ModelSerializer):
    messageId = serializers.IntegerField(source="id", read_only=True)
    publicId = serializers.CharField(source="public_id", read_only=True)

    class Meta:
        model = ChatMessage
        fields = ["messageId", "publicId", "role", "content", "created_at"]
