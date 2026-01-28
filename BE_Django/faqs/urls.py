from django.urls import path
from . import views

urlpatterns = [
    path("faqs/categories/<str:categoryname>", views.FaqCategoryListView.as_view()),  # GET
    path("faqs/<int:faq_id>", views.FaqDetailView.as_view()),  # GET/POST
]
