from django.urls import path
from . import views

urlpatterns = [
    path("faqs/categories/<str:category_name>", views.FAQCategoryView.as_view()),
    path("faqs/<int:faq_id>", views.FAQDetailView.as_view()),
    path("chat/sessions", views.ChatSessionView.as_view()),
    path("chat/sessions/messages", views.ChatSessionMessagesView.as_view()),
]
