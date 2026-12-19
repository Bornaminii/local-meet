from django.contrib import admin
from django.urls import include, path

from common.views import health

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health, name="health"),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("contacts.urls")),
    path("api/", include("meetings.urls")),
    path("api/", include("invitations.urls")),
    path("api/", include("notifications.urls")),
    path("api/", include("chat.urls")),
    path("api/livekit/", include("livekit_integration.urls")),
]
