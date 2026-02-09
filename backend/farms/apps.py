from django.apps import AppConfig


class FarmsConfig(AppConfig):
    name = "farms"

    def ready(self):
        # Register signals
        from . import signals  # noqa: F401
