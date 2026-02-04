from django.db import migrations, models
import uuid


def populate_public_ids(apps, schema_editor):
    ChatMessage = apps.get_model("faqs", "ChatMessage")
    for msg in ChatMessage.objects.filter(public_id__isnull=True):
        msg.public_id = f"msg_{uuid.uuid4().hex}"
        msg.save(update_fields=["public_id"])


class Migration(migrations.Migration):

    dependencies = [
        ("faqs", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="chatmessage",
            name="public_id",
            field=models.CharField(editable=False, max_length=40, null=True, blank=True),
        ),
        migrations.RunPython(populate_public_ids, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="chatmessage",
            name="public_id",
            field=models.CharField(editable=False, max_length=40, unique=True),
        ),
    ]
