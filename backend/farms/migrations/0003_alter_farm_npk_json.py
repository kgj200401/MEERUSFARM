from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("farms", "0002_farm_name"),
    ]

    operations = [
        migrations.AlterField(
            model_name="farm",
            name="NPK",
            field=models.JSONField(blank=True, default=dict),
        ),
    ]
