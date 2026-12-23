from django.db import models
from django.db.models import Q


class Day(models.Model):
    date = models.DateField(primary_key=True)
    plan = models.CharField(max_length=16, blank=True)
    machines = models.JSONField(null=True)
    elapsed = models.PositiveIntegerField(default=0)
    started = models.DateTimeField(null=True)
    current = models.CharField(max_length=40, blank=True)
    rest_until = models.DateTimeField(null=True)
    treadmill = models.DateTimeField(null=True)
    postponed = models.BooleanField(default=False)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["active"], condition=Q(active=True), name="one_live_day")
        ]

    active = models.BooleanField(default=False)


class Schedule(models.Model):
    goal = models.CharField(max_length=16, blank=True)
    start = models.DateField(primary_key=True)
    plan = models.CharField(max_length=16)


class WeeklyCycle(models.Model):
    start = models.DateField(primary_key=True)
    monday = models.DateField()
    goal = models.CharField(max_length=16)
    days = models.JSONField(default=list)
    off = models.JSONField(default=list)


class Entry(models.Model):
    day = models.ForeignKey(Day, on_delete=models.CASCADE, related_name="entries")
    machine = models.CharField(max_length=40)
    kg = models.FloatField(null=True)
    reps = models.PositiveIntegerField(null=True)
    rest = models.PositiveIntegerField(null=True)
    seconds = models.PositiveIntegerField(null=True)
    speed = models.FloatField(null=True)
    slope = models.FloatField(null=True)
    km = models.FloatField(null=True)
    kcal = models.PositiveIntegerField(null=True)

    class Meta:
        ordering = ["id"]


class PersonalMachine(models.Model):
    name = models.CharField(max_length=60)
    muscle = models.CharField(max_length=40)
    photo = models.BinaryField()

    @property
    def key(self):
        return f"mine_{self.pk}"


class Favorite(models.Model):
    machine = models.CharField(max_length=40, primary_key=True)


class MachineNote(models.Model):
    machine = models.CharField(max_length=40, primary_key=True)
    text = models.CharField(max_length=240)


class Profile(models.Model):
    """Single owner, same scope as the training journal."""

    height_cm = models.DecimalField(max_digits=5, decimal_places=2, null=True)


class Measurement(models.Model):
    muscle_kg = models.DecimalField(max_digits=5, decimal_places=2, null=True)
    fat_pct = models.DecimalField(max_digits=5, decimal_places=2, null=True)
    date = models.DateField(primary_key=True)
    kg = models.DecimalField(max_digits=5, decimal_places=2, null=True)
    photo = models.BinaryField(null=True)
    has_photo = models.BooleanField(default=False)


class AppliedAction(models.Model):
    """Deduplicate writes after a lost response or repeated offline sync."""
    key = models.UUIDField(primary_key=True)
    created = models.DateTimeField(auto_now_add=True)


class Routine(models.Model):
    day = models.ForeignKey(Day, on_delete=models.CASCADE, related_name="routines")
    kind = models.CharField(max_length=16)
    seconds = models.PositiveIntegerField()
