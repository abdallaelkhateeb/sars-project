# Adds the two "where is it in words" fields the SMS reads.
# The values are filled by seed_demo (only into empty rows), so re-running the
# seed never overwrites an address someone typed in.
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("atms", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="atm",
            name="address",
            field=models.CharField(blank=True, default="", max_length=255),
        ),
        migrations.AddField(
            model_name="atm",
            name="landmark",
            field=models.CharField(blank=True, default="", max_length=255),
        ),
    ]
