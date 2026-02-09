from django.conf import settings
from .models import AuditLog


class AuditLogMiddleware:
    """
    Server-side audit logging for write operations.
    Frontend has no visibility into these logs.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)

        if not getattr(settings, "AUDIT_LOG_ENABLED", True):
            return response

        # Log only write operations or auth endpoints
        method = request.method.upper()
        path = request.path or ""
        is_write = method in {"POST", "PUT", "PATCH", "DELETE"}
        is_auth = path.startswith("/api/auth") or path.startswith("/api/chat/sessions")

        if not (is_write or is_auth):
            return response

        try:
            user = request.user if getattr(request, "user", None) and request.user.is_authenticated else None
            ip = request.META.get("HTTP_X_FORWARDED_FOR", "").split(",")[0].strip() or request.META.get("REMOTE_ADDR", "")
            AuditLog.objects.create(
                user=user,
                action="AUTH" if is_auth else "WRITE",
                method=method,
                path=path[:200],
                status_code=getattr(response, "status_code", 0) or 0,
                ip=ip[:45],
                user_agent=(request.META.get("HTTP_USER_AGENT", "") or "")[:255],
                meta={
                    "query": request.META.get("QUERY_STRING", "")[:500],
                },
            )
        except Exception:
            # Never block request on audit failure
            pass

        return response
