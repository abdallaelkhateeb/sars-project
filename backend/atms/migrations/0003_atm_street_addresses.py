# Upgrades the place text from district-level ("عين شمس، القاهرة") to a street
# address + landmark, using atms/places.py.
#
# Only rows that are empty, or still hold the generated district text, are
# touched: an address someone typed in by hand is left exactly as it is.
from django.db import migrations


def upgrade_places(apps, schema_editor):
    from atms.places import describe_place, district_text

    ATM = apps.get_model("atms", "ATM")
    changed = []
    for atm in ATM.objects.all().iterator():
        generated_before = district_text(atm.branch_name, atm.latitude, atm.longitude)
        if atm.address and atm.address != generated_before:
            continue  # typed in by a person: hands off
        atm.address, landmark = describe_place(
            atm.branch_name, atm.latitude, atm.longitude, atm.atm_id
        )
        if not atm.landmark:
            atm.landmark = landmark
        changed.append(atm)

    if changed:
        ATM.objects.bulk_update(changed, ["address", "landmark"], batch_size=200)


class Migration(migrations.Migration):

    dependencies = [
        ("atms", "0002_atm_address_landmark"),
    ]

    operations = [
        migrations.RunPython(upgrade_places, migrations.RunPython.noop),
    ]
