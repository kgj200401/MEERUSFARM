from django.urls import path
from . import views

urlpatterns = [
    path("chat/sessions", views.ChatSessionView.as_view()),  # POST/GET/DELETE
    path("chat/sessions/messages", views.ChatMessageView.as_view()),  # GET/POST
]
