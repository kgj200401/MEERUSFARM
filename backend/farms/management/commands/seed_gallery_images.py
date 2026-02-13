import random
from datetime import timedelta

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from farms.models import Sector, PlantPhoto


def make_url(seed, kind):
    # Static random image URLs (no download here)
    return f"https://picsum.photos/seed/{seed}/800/600?{kind}=1"


class Command(BaseCommand):
    help = "Seed random gallery images for sectors"

    def add_arguments(self, parser):
        parser.add_argument(
            "--per-sector",
            type=int,
            default=3,
            help="Number of photos per sector",
        )
        parser.add_argument(
            "--seed",
            type=int,
            default=None,
            help="Random seed for reproducible URLs",
        )
        parser.add_argument(
            "--sector-ids",
            type=str,
            default="",
            help="Comma-separated sector IDs to target (optional)",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        per_sector = max(0, options["per_sector"])
        if per_sector <= 0:
            raise CommandError("--per-sector must be positive")

        if options["seed"] is not None:
            random.seed(options["seed"])

        sector_ids_raw = options["sector_ids"].strip()
        if sector_ids_raw:
            ids = [int(s.strip()) for s in sector_ids_raw.split(",") if s.strip().isdigit()]
            sectors = list(Sector.objects.filter(id__in=ids))
        else:
            sectors = list(Sector.objects.all())

        if not sectors:
            raise CommandError("No sectors found to seed.")

        now = timezone.now()
        created = 0
        for sector in sectors:
            for i in range(per_sector):
                seed = random.randint(1, 1_000_000_000)
                ts = now - timedelta(minutes=random.randint(0, 60 * 24 * 14))
                PlantPhoto.objects.create(
                    sector=sector,
                    time_stamp=ts,
                    origin_url=make_url(seed, "origin"),
                    seg_url=make_url(seed, "seg"),
                    info_text="Sample",
                    level=round(random.uniform(0, 100), 1),
                    is_checked=random.choice([True, False]),
                )
                created += 1

        self.stdout.write(self.style.SUCCESS(f"Created {created} gallery photo(s)."))
