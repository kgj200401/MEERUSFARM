from django.urls import path, include
from . import views
from django.conf import settings
from django.conf.urls.static import static

me_patterns = [
    path("", views.MeView.as_view()),
    path("alarms", views.MeAlarmsView.as_view()),
    path("alarms/", views.MeAlarmsView.as_view()),
    path("thresholds", views.MeThresholdsView.as_view()),
    path("thresholds/", views.MeThresholdsView.as_view()),
]

auth_patterns = [
    path("signup/", views.SignupView.as_view()),
    path("login/", views.LoginView.as_view()),
    path("logout/", views.LogoutView.as_view()),
    path("logout-all/", views.LogoutAllView.as_view()),
    path("password/reset-request/", views.PasswordResetRequestAPI.as_view()),
    path("password/reset-confirm/", views.PasswordResetConfirmAPI.as_view()),
    path("refresh", views.RefreshView.as_view()),
    path("refresh/", views.RefreshView.as_view()),
]

urlpatterns = [
    path("me/", include((me_patterns, "accounts"), namespace="me")),
    path("auth/", include((auth_patterns, "accounts"), namespace="auth")),
]
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
