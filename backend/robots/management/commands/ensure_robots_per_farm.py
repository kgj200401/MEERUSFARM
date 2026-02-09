from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from farms.models import Farm
from robots.models import Robot


class Command(BaseCommand):
    help = "Ensure each farm has at least one robot"

    def add_arguments(self, parser):
        parser.add_argument(
            "--prefix",
            type=str,
            default="Robot",
            help="Robot name prefix",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        prefix = options["prefix"].strip() or "Robot"
        farms = list(Farm.objects.select_related("user").all())
        if not farms:
            self.stdout.write(self.style.WARNING("No farms found."))
            return

        existing_farm_ids = set(
            Robot.objects.values_list("farm_id", flat=True)
        )
        created = 0
        for farm in farms:
            if farm.id in existing_farm_ids:
                continue
            owner = farm.user
            if owner is None:
                continue
            sn = f"SN-{timezone.now().strftime('%Y%m%d%H%M%S')}-{farm.id}"
            Robot.objects.create(
                farm=farm,
                user=owner,
                name=f"{prefix} {farm.name or farm.id}",
                SN=sn,
                battery=100,
                status="IDLE",
                mode="Auto",
                rodot_mode="PATROL",
            )
            created += 1

        self.stdout.write(self.style.SUCCESS(f"Created {created} robot(s)."))
