import os
from django.conf import settings
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Initialise le compte privé de YFit."

    def handle(self, *args, **kwargs):
        if settings.LOCAL:
            return
        password = os.environ.get("YFIT_PASSWORD", "")
        if len(password) < 12:
            raise CommandError("YFIT_PASSWORD doit contenir au moins 12 caractères.")
        owner, created = User.objects.get_or_create(username="yessin")
        if created or not owner.check_password(password):
            owner.set_password(password)
            owner.save()
