from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import path,include

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("accounts.urls")),
    path("api/", include("robots.urls")),
    path("api/", include("farms.urls")),
    path("api/", include("faqs.urls")),
    path("api/", include("chats.urls")),
    path("api/", include("reports.urls")),
    
]
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
