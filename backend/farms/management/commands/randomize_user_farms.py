import random

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from accounts.models import User
from farms.models import Farm, Sector


def _rand_npk():
    # NPK 합 100을 무작위로 분할
    n = random.randint(0, 100)
    p = random.randint(0, 100 - n)
    k = 100 - n - p
    return {"N": n, "P": p, "K": k}


def _rand_env():
    return {
        "temp": round(random.uniform(10.0, 40.0), 1),
        "humid": round(random.uniform(0.0, 100.0), 1),
        "ph": round(random.uniform(4.0, 11.0), 2),
        "illum": random.randint(400, 800),
        "severity": round(random.uniform(0.0, 40.0), 1),
    }


def _clamp(value, min_value, max_value):
    return max(min_value, min(max_value, value))


def _smooth_temp(base_temp, row, col, rows, cols):
    # 인접 섹터 간 급격한 온도차를 줄이기 위한 완만한 흐름
    row_factor = (row / max(1, rows - 1)) - 0.5
    col_factor = (col / max(1, cols - 1)) - 0.5
    gradient = (row_factor * 4.0) + (col_factor * 3.0)
    noise = random.uniform(-1.5, 1.5)
    return _clamp(base_temp + gradient + noise, 10.0, 40.0)


def _parse_layouts(raw):
    layouts = []
    for part in raw.split(","):
        part = part.strip()
        if not part:
            continue
        if "x" not in part:
            raise CommandError(f"Invalid layout format: {part}")
        rows_s, cols_s = part.lower().split("x", 1)
        rows = int(rows_s)
        cols = int(cols_s)
        if rows <= 0 or cols <= 0:
            raise CommandError(f"Layout must be positive: {part}")
        layouts.append((rows, cols))
    return layouts


class Command(BaseCommand):
    help = "Randomize sector layouts and values for all farms of a user"

    def add_arguments(self, parser):
        parser.add_argument("email", type=str, help="User email")
        parser.add_argument(
            "--layouts",
            type=str,
            default="3x4,4x3,2x5,5x2",
            help="Comma-separated layouts to apply in order (rowsxcols)",
        )
        parser.add_argument(
            "--seed",
            type=int,
            default=None,
            help="Random seed for reproducible values",
        )
        parser.add_argument(
            "--keep-sectors",
            action="store_true",
            help="Do not delete existing sectors before creating new ones",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        email = options["email"].strip().lower()
        layouts = _parse_layouts(options["layouts"])

        if options["seed"] is not None:
            random.seed(options["seed"])

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist as exc:
            raise CommandError(f"User not found: {email}") from exc

        farms = list(Farm.objects.filter(user=user).order_by("id"))
        if not farms:
            raise CommandError(f"No farms found for {email}")

        for idx, farm in enumerate(farms):
            layout = layouts[idx % len(layouts)]
            rows, cols = layout

            if not options["keep_sectors"]:
                Sector.objects.filter(farm=farm).delete()
                farm.row = rows
                farm.column = cols
                farm.floors = max(1, farm.floors or 1)

                sectors = []
                for r in range(rows):
                    for c in range(cols):
                        s_env = _rand_env()
                        temp = _smooth_temp(s_env["temp"], r, c, rows, cols)
                        sectors.append(
                            Sector(
                                farm=farm,
                                name=f"{chr(65 + r)}{c + 1}",
                                row=r + 1,
                                col=c + 1,
                                soil_temperature=temp,
                                soil_humidity=round(random.uniform(0.0, 100.0), 1),
                                soil_ph=s_env["ph"],
                                soil_npk=_rand_npk(),
                                severity=s_env["severity"],
                                illumination=s_env["illum"],
                                air_temperature=temp,
                                air_humidity=s_env["humid"],
                            )
                        )
                if sectors:
                    Sector.objects.bulk_create(sectors)
                sector_values = sectors
            else:
                sector_values = list(Sector.objects.filter(farm=farm))
                if not sector_values:
                    # No sectors exist; fall back to creating them.
                    farm.row = rows
                    farm.column = cols
                    farm.floors = max(1, farm.floors or 1)
                    sectors = []
                    for r in range(rows):
                        for c in range(cols):
                            s_env = _rand_env()
                            temp = _smooth_temp(s_env["temp"], r, c, rows, cols)
                            sectors.append(
                                Sector(
                                    farm=farm,
                                    name=f"{chr(65 + r)}{c + 1}",
                                    row=r + 1,
                                    col=c + 1,
                                    soil_temperature=temp,
                                    soil_humidity=round(random.uniform(0.0, 100.0), 1),
                                    soil_ph=s_env["ph"],
                                    soil_npk=_rand_npk(),
                                    severity=s_env["severity"],
                                    illumination=s_env["illum"],
                                    air_temperature=temp,
                                    air_humidity=s_env["humid"],
                                )
                            )
                    if sectors:
                        Sector.objects.bulk_create(sectors)
                    sector_values = sectors
                else:
                    for sector in sector_values:
                        s_env = _rand_env()
                        temp = _smooth_temp(s_env["temp"], (sector.row or 1) - 1, (sector.col or 1) - 1, rows, cols)
                        sector.air_temperature = temp
                        sector.air_humidity = s_env["humid"]
                        sector.illumination = s_env["illum"]
                        sector.severity = s_env["severity"]
                        sector.soil_temperature = temp
                        sector.soil_humidity = round(random.uniform(0.0, 100.0), 1)
                        sector.soil_ph = s_env["ph"]
                        sector.soil_npk = _rand_npk()
                    Sector.objects.bulk_update(
                        sector_values,
                        [
                            "air_temperature",
                            "air_humidity",
                            "illumination",
                            "severity",
                            "soil_temperature",
                            "soil_humidity",
                            "soil_ph",
                            "soil_npk",
                        ],
                    )
            if sector_values:
                avg_temp = sum(s.air_temperature for s in sector_values) / len(sector_values)
                avg_humid = sum(s.air_humidity for s in sector_values) / len(sector_values)
                avg_severity = sum(s.severity for s in sector_values) / len(sector_values)
                avg_light = sum(s.illumination for s in sector_values) / len(sector_values)
                avg_ph = sum(s.soil_ph for s in sector_values) / len(sector_values)
                n_vals, p_vals, k_vals = [], [], []
                for s in sector_values:
                    npk = s.soil_npk or {}
                    n_vals.append(npk.get("N", 0))
                    p_vals.append(npk.get("P", 0))
                    k_vals.append(npk.get("K", 0))

                farm.total_temperature = round(avg_temp, 1)
                farm.total_humidity = round(avg_humid, 1)
                farm.air_temperature = round(avg_temp, 1)
                farm.air_humidity = round(avg_humid, 1)
                farm.severity = round(avg_severity, 1)
                farm.illumination = round(avg_light, 1)
                farm.pH = round(avg_ph, 2)
                farm.NPK = {
                    "N": round(sum(n_vals) / len(n_vals), 1) if n_vals else 0,
                    "P": round(sum(p_vals) / len(p_vals), 1) if p_vals else 0,
                    "K": round(sum(k_vals) / len(k_vals), 1) if k_vals else 0,
                }

            farm.save()

        self.stdout.write(
            self.style.SUCCESS(
                f"Updated {len(farms)} farm(s) for {email} "
                f"with layouts: {', '.join([f'{r}x{c}' for r, c in layouts])}"
            )
        )
