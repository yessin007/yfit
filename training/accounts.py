from django.conf import settings
from django.contrib.auth import get_user_model


def account(request):
    if settings.LOCAL:
        owner, _ = get_user_model().objects.get_or_create(username="yessin")
        return owner
    return request.user
