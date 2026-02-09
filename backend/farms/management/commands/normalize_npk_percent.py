import random

from django.core.management.base import BaseCommand
from django.db import transaction

from farms.models import Farm, Sector


def normalize_triplet(n, p, k):
    nums = [v for v in (n, p, k) if isinstance(v, (int, float))]
    if not nums:
        # random but sums to 100
        a = random.uniform(20, 50)
        b = random.uniform(15, 40)
        c = max(0.0, 100.0 - a - b)
        return round(a, 1), round(b, 1), round(c, 1)

    total = (n or 0) + (p or 0) + (k or 0)
    if total <= 0:
        a = random.uniform(20, 50)
        b = random.uniform(15, 40)
        c = max(0.0, 100.0 - a - b)
        return round(a, 1), round(b, 1), round(c, 1)

    return (
        round((n or 0) / total * 100, 1),
        round((p or 0) / total * 100, 1),
        round((k or 0) / total * 100, 1),
    )


class Command(BaseCommand):
    help = "Normalize soil_npk to percentages that sum to 100"

    @transaction.atomic
    def handle(self, *args, **options):
        sectors = Sector.objects.all()
        if not sectors.exists():
            self.stdout.write(self.style.WARNING("No sectors found."))
            return

        updated = 0
        for sector in sectors:
            npk = sector.soil_npk or {}
            n = npk.get("N", npk.get("n"))
            p = npk.get("P", npk.get("p"))
            k = npk.get("K", npk.get("k"))

            n, p, k = normalize_triplet(n, p, k)
            sector.soil_npk = {"N": n, "P": p, "K": k}
            sector.save(update_fields=["soil_npk"])
            updated += 1

        # Update farm NPK as average N/P/K percent
        for farm in Farm.objects.all():
            farm_sectors = farm.sectors.all()
            if not farm_sectors:
                continue
            n_vals = []
            p_vals = []
            k_vals = []
            for s in farm_sectors:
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
            farm.NPK = {
                "N": round(sum(n_vals) / len(n_vals), 1) if n_vals else 0,
                "P": round(sum(p_vals) / len(p_vals), 1) if p_vals else 0,
                "K": round(sum(k_vals) / len(k_vals), 1) if k_vals else 0,
            }
            farm.save(update_fields=["NPK"])

        self.stdout.write(self.style.SUCCESS(f"Normalized NPK for {updated} sectors."))
