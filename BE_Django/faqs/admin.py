from django.contrib import admin
from .models import FAQ,ChatMessage,ChatSession

admin.site.register(FAQ)
admin.site.register(ChatMessage)
admin.site.register(ChatSession)