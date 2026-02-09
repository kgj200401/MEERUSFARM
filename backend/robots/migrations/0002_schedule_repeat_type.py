from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("robots", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="schedule",
            name="repeat_type",
            field=models.CharField(choices=[("DAILY", "DAILY"), ("ONCE", "ONCE")], default="DAILY", max_length=10),
        ),
    ]
