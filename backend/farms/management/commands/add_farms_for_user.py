import random

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from accounts.models import User
from farms.models import Farm, FarmSetting, Sector


def _rand_npk():
    return {
        "N": round(random.uniform(10.0, 25.0), 1),
        "P": round(random.uniform(6.0, 18.0), 1),
        "K": round(random.uniform(8.0, 22.0), 1),
    }


def _rand_env():
    return {
        "temp": round(random.uniform(18.0, 28.0), 1),
        "humid": round(random.uniform(40.0, 75.0), 1),
        "ph": round(random.uniform(5.5, 7.5), 2),
        "illum": random.randint(300, 900),
        "severity": round(random.uniform(0.0, 35.0), 1),
    }


class Command(BaseCommand):
    help = "Add farms for a specific user by email"

    def add_arguments(self, parser):
        parser.add_argument("email", type=str, help="User email")
        parser.add_argument("--count", type=int, default=2, help="Number of farms to create")
        parser.add_argument("--rows", type=int, default=3, help="Farm row count")
        parser.add_argument("--cols", type=int, default=4, help="Farm column count")
        parser.add_argument("--floors", type=int, default=1, help="Farm floors")
        parser.add_argument("--seed", type=int, default=None, help="Random seed for reproducible data")

    @transaction.atomic
    def handle(self, *args, **options):
        email = options["email"].strip().lower()
        count = max(0, options["count"])
        rows = max(1, options["rows"])
        cols = max(1, options["cols"])
        floors = max(1, options["floors"])

        if count <= 0:
            raise CommandError("--count must be positive")

        if options["seed"] is not None:
            random.seed(options["seed"])

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist as exc:
            raise CommandError(f"User not found: {email}") from exc

        existing_count = Farm.objects.filter(user=user).count()

        created_farms = []
        for idx in range(1, count + 1):
            seq = existing_count + idx
            env = _rand_env()
            farm = Farm.objects.create(
                user=user,
                name=f"SSAFY Farm {seq}",
                address=f"SSAFY Address {seq}",
                row=rows,
                column=cols,
                floors=floors,
                total_temperature=env["temp"],
                total_humidity=env["humid"],
                air_temperature=env["temp"],
                air_humidity=env["humid"],
                pH=env["ph"],
                illumination=env["illum"],
                severity=env["severity"],
                NPK=_rand_npk(),
            )
            FarmSetting.objects.get_or_create(farm=farm)

            sectors = []
            for r in range(rows):
                for c in range(cols):
                    s_env = _rand_env()
                    sectors.append(
                        Sector(
                            farm=farm,
                            name=f"{chr(65 + r)}{c + 1}",
                            row=r + 1,
                            col=c + 1,
                            soil_temperature=round(random.uniform(15.0, 25.0), 1),
                            soil_humidity=round(random.uniform(30.0, 70.0), 1),
                            soil_ph=round(random.uniform(5.5, 7.5), 2),
                            soil_npk=_rand_npk(),
                            severity=s_env["severity"],
                            illumination=s_env["illum"],
                            air_temperature=s_env["temp"],
                            air_humidity=s_env["humid"],
                        )
                    )
            if sectors:
                Sector.objects.bulk_create(sectors)

            created_farms.append(farm)

        self.stdout.write(
            self.style.SUCCESS(
                f"Created {len(created_farms)} farm(s) for {email}: "
                + ", ".join(str(f.id) for f in created_farms)
            )
        )
