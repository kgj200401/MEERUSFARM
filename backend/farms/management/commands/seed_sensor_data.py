import random
from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import User
from farms.models import Farm, Sector, FarmLog
from robots.models import Robot, RobotLog, Schedule


def clamp(value, min_value, max_value):
    return max(min_value, min(max_value, value))


def make_npk():
    return {
        "N": round(random.uniform(5.0, 18.0), 1),
        "P": round(random.uniform(4.0, 14.0), 1),
        "K": round(random.uniform(5.0, 16.0), 1),
    }


class Command(BaseCommand):
    help = "Seed sensor values, sectors, robot schedules/logs for local dev"

    def add_arguments(self, parser):
        parser.add_argument(
            "--seed",
            type=int,
            default=42,
            help="Random seed for reproducible data",
        )
        parser.add_argument(
            "--farm-logs",
            type=int,
            default=5,
            help="Number of farm logs per farm",
        )
        parser.add_argument(
            "--robot-logs",
            type=int,
            default=5,
            help="Number of robot logs per robot",
        )
        parser.add_argument(
            "--schedules",
            type=int,
            default=3,
            help="Number of schedules per robot",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        random.seed(options["seed"])

        farms = list(Farm.objects.select_related("user"))
        if not farms:
            self.stdout.write(self.style.ERROR("No farms found. Seed farms first."))
            return

        existing_robots = list(Robot.objects.select_related("farm", "user"))

        # Ensure each farm has at least one robot. Add one robot to a farm without robots.
        farm_ids_with_robot = {robot.farm_id for robot in existing_robots}
        farms_without_robot = [farm for farm in farms if farm.id not in farm_ids_with_robot]
        if farms_without_robot:
            target_farm = farms_without_robot[0]
            owner = target_farm.user or User.objects.first()
            if owner:
                sn = f"SN-{timezone.now().strftime('%Y%m%d%H%M%S')}-{target_farm.id}"
                Robot.objects.create(
                    farm=target_farm,
                    user=owner,
                    name=f"Robot {target_farm.name or target_farm.id}",
                    SN=sn,
                    battery=random.randint(60, 100),
                    status="IDLE",
                    mode="Auto",
                    rodot_mode="PATROL",
                )
                self.stdout.write(self.style.SUCCESS(f"Added robot to farm {target_farm.id}."))

        # Refresh robots after possible insert
        robots = list(Robot.objects.select_related("farm"))

        # Fill sectors to match farm grid and apply sensor values
        for farm in farms:
            existing = Sector.objects.filter(farm=farm)
            positions = {
                (s.row, s.col) for s in existing if s.row is not None and s.col is not None
            }

            new_sectors = []
            for r in range(1, farm.row + 1):
                for c in range(1, farm.column + 1):
                    if (r, c) in positions:
                        continue
                    name = f"{r}-{c}"
                    if existing.filter(name=name).exists():
                        name = f"S{r}-{c}"
                    new_sectors.append(
                        Sector(
                            farm=farm,
                            name=name,
                            row=r,
                            col=c,
                        )
                    )

            if new_sectors:
                Sector.objects.bulk_create(new_sectors)
                self.stdout.write(
                    self.style.SUCCESS(
                        f"Filled {len(new_sectors)} sectors for farm {farm.id}."
                    )
                )

            # Update sensor values for all sectors in this farm
            sectors = Sector.objects.filter(farm=farm)
            for sector in sectors:
                sector.air_temperature = round(random.uniform(18.0, 30.0), 1)
                sector.air_humidity = round(random.uniform(40.0, 80.0), 1)
                sector.illumination = round(random.uniform(300.0, 800.0), 1)
                sector.severity = round(random.uniform(0.0, 30.0), 1)
                sector.soil_temperature = round(random.uniform(15.0, 28.0), 1)
                sector.soil_humidity = round(random.uniform(30.0, 70.0), 1)
                sector.soil_ph = round(random.uniform(5.5, 7.0), 2)
                sector.soil_npk = make_npk()
                sector.save(update_fields=[
                    "air_temperature",
                    "air_humidity",
                    "illumination",
                    "severity",
                    "soil_temperature",
                    "soil_humidity",
                    "soil_ph",
                    "soil_npk",
                ])

            # Aggregate farm sensor values from sectors
            sector_values = list(sectors)
            if sector_values:
                avg_temp = sum(s.air_temperature for s in sector_values) / len(sector_values)
                avg_humid = sum(s.air_humidity for s in sector_values) / len(sector_values)
                avg_severity = sum(s.severity for s in sector_values) / len(sector_values)
                avg_light = sum(s.illumination for s in sector_values) / len(sector_values)
                avg_ph = sum(s.soil_ph for s in sector_values) / len(sector_values)
                n_vals = []
                p_vals = []
                k_vals = []
                for s in sector_values:
                    npk = s.soil_npk or {}
                    n = npk.get("N", npk.get("n"))
                    p = npk.get("P", npk.get("p"))
                    k = npk.get("K", npk.get("k"))
                    if isinstance(n, (int, float)):
                        n_vals.append(n)
                    if isinstance(p, (int, float)):
                        p_vals.append(p)
                    if isinstance(k, (int, float)):
                        k_vals.append(k)

                farm.total_temperature = round(avg_temp, 1)
                farm.total_humidity = round(avg_humid, 1)
                farm.severity = round(avg_severity, 1)
                farm.illumination = round(avg_light, 1)
                farm.pH = round(avg_ph, 2)
                farm.NPK = {
                    "N": round(sum(n_vals) / len(n_vals), 1) if n_vals else 0,
                    "P": round(sum(p_vals) / len(p_vals), 1) if p_vals else 0,
                    "K": round(sum(k_vals) / len(k_vals), 1) if k_vals else 0,
                }
                farm.save(
                    update_fields=[
                        "total_temperature",
                        "total_humidity",
                        "severity",
                        "illumination",
                        "pH",
                        "NPK",
                    ]
                )

            # Create farm logs
            for idx in range(options["farm_logs"]):
                FarmLog.objects.create(
                    farm=farm,
                    sector=None,
                    title=f"Farm {farm.id} Log {idx + 1}",
                    content="자동 생성된 테스트 로그입니다.",
                    category="SENSOR",
                    progression_rate=round(random.uniform(0, 100), 1),
                )

        # Robot logs and schedules
        now = timezone.now()
        for robot in robots:
            for idx in range(options["robot_logs"]):
                RobotLog.objects.create(
                    robot=robot,
                    title=f"Robot {robot.id} Log {idx + 1}",
                    content="자동 생성된 테스트 로그입니다.",
                    category="STATUS",
                    progression_rate=round(random.uniform(0, 100), 1),
                )

            for idx in range(options["schedules"]):
                Schedule.objects.create(
                    robot=robot,
                    mode="PATROL",
                    time=now + timedelta(hours=idx + 1),
                )

        self.stdout.write(self.style.SUCCESS("Sensor values, sectors, logs, schedules seeded."))
