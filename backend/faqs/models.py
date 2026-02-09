from django.db import models
from django.conf import settings
import uuid


class FAQ(models.Model):
    question = models.CharField(max_length=50)
    answer = models.TextField()
    category = models.CharField(max_length=50)
    hits = models.IntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)  # ✅ 권장사항

    def __str__(self):
        return f"FAQ(id={self.id}, category={self.category})"


class ChatSession(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="chat_sessions")
    title = models.CharField(max_length=100, null=True, blank=True)  # ✅ 권장사항
    channel = models.CharField(max_length=50, default="web")
    session_id = models.UUIDField(default=uuid.uuid4, unique=True) # ADDED THIS FIELD

    created_at = models.DateTimeField(auto_now_add=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True) # ADDED THIS FIELD FOR CONSISTENCY WITH SERIALIZER

    class Meta:
        indexes = [
            models.Index(fields=["user", "-created_at"]),
        ]


class ChatMessage(models.Model):
    ROLE_CHOICES = (("user", "user"), ("assistant", "assistant"), ("system", "system"))

    session = models.ForeignKey(ChatSession, on_delete=models.CASCADE, related_name="messages")
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)
    content = models.TextField()
    public_id = models.CharField(max_length=40, unique=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=["session", "-created_at"]),
        ]

    def save(self, *args, **kwargs):
        if not self.public_id:
            self.public_id = f"msg_{uuid.uuid4().hex}"
        super().save(*args, **kwargs)