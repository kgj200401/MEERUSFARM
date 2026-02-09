from django.db import transaction
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils import timezone

from farms.models import FarmLog, PlantPhoto
from reports.models import Report
from reports.services import generate_and_save_report


def _is_patrol_complete(log: FarmLog) -> bool:
    title = (log.title or "").strip()
    content = (log.content or "").strip()
    return "순찰 완료" in title or "순찰 완료" in content


@receiver(post_save, sender=FarmLog)
def create_report_on_patrol_complete(sender, instance: FarmLog, created: bool, **kwargs):
    if not created:
        return
    if instance.report_id:
        return
    if not _is_patrol_complete(instance):
        return

    farm_id = instance.farm_id
    if not farm_id:
        return

    def _create_and_link():
        report = generate_and_save_report(farm_id)
        if not report:
            return

        ts = instance.create_time or timezone.now()
        Report.objects.filter(pk=report.pk).update(created_at=ts, time_stamp=ts)

        FarmLog.objects.filter(pk=instance.pk).update(report=report)
        PlantPhoto.objects.filter(sector__farm_id=farm_id).update(time_stamp=ts)

    transaction.on_commit(_create_and_link)
