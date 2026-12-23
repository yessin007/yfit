from django.db import migrations
from django.core.management.color import no_style


def copy_owner(apps, schema_editor):
    db = schema_editor.connection.alias
    old_names = ("Day", "Entry", "Routine", "Schedule", "WeeklyCycle",
                 "PersonalMachine", "Favorite", "MachineNote", "Profile",
                 "Measurement", "AppliedAction")
    old = {name: apps.get_model("training", name).objects.using(db) for name in old_names}
    if not any(query.exists() for query in old.values()):
        return
    User = apps.get_model("auth", "User")
    user, _ = User.objects.using(db).get_or_create(username="yessin")
    new = {name: apps.get_model("training", "Account" + name).objects.using(db)
           for name in old_names}

    day_ids = {}
    for row in old["Day"].all():
        copy = new["Day"].create(
            user_id=user.pk, date=row.date, plan=row.plan, machines=row.machines,
            elapsed=row.elapsed, started=row.started, current=row.current,
            rest_until=row.rest_until, treadmill=row.treadmill,
            postponed=row.postponed, active=row.active,
        )
        day_ids[row.date] = copy.pk
    entry_fields = ("machine", "kg", "reps", "rest", "seconds", "speed", "slope", "km", "kcal")
    for row in old["Entry"].all():
        new["Entry"].create(pk=row.pk, day_id=day_ids[row.day_id],
                            **{field: getattr(row, field) for field in entry_fields})
    for row in old["Routine"].all():
        new["Routine"].create(pk=row.pk, day_id=day_ids[row.day_id],
                              kind=row.kind, seconds=row.seconds)
    for row in old["Schedule"].all():
        new["Schedule"].create(user_id=user.pk, start=row.start, goal=row.goal, plan=row.plan)
    for row in old["WeeklyCycle"].all():
        new["WeeklyCycle"].create(user_id=user.pk, start=row.start, monday=row.monday,
                                  goal=row.goal, days=row.days, off=row.off)
    for row in old["PersonalMachine"].all():
        new["PersonalMachine"].create(pk=row.pk, user_id=user.pk, name=row.name,
                                      muscle=row.muscle, photo=row.photo)
    for row in old["Favorite"].all():
        new["Favorite"].create(user_id=user.pk, machine=row.machine)
    for row in old["MachineNote"].all():
        new["MachineNote"].create(user_id=user.pk, machine=row.machine, text=row.text)
    for row in old["Profile"].all():
        new["Profile"].create(user_id=user.pk, height_cm=row.height_cm)
    for row in old["Measurement"].all():
        new["Measurement"].create(user_id=user.pk, date=row.date, kg=row.kg,
                                  photo=row.photo, has_photo=row.has_photo,
                                  muscle_kg=row.muscle_kg, fat_pct=row.fat_pct)
    for row in old["AppliedAction"].all():
        new["AppliedAction"].create(user_id=user.pk, key=row.key, created=row.created)
    for sql in schema_editor.connection.ops.sequence_reset_sql(
        no_style(), [apps.get_model("training", "Account" + name)
                     for name in ("Entry", "Routine", "PersonalMachine")]
    ):
        schema_editor.execute(sql)


class Migration(migrations.Migration):
    dependencies = [("training", "0010_accountprofile_accountday_accountentry_and_more")]
    operations = [migrations.RunPython(copy_owner, migrations.RunPython.noop)]
