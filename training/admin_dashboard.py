from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import PermissionDenied, ValidationError
from django.db import transaction
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods, require_POST


def owner_only(request):
    if not request.user.is_authenticated:
        return redirect("/login/")
    if request.user.username != "yessin":
        raise PermissionDenied
    return None


def managed_user(pk):
    return get_object_or_404(get_user_model().objects.exclude(username="yessin"), pk=pk)


def page(request, error="", selected=None):
    return render(request, "manage.html", {
        "users": get_user_model().objects.exclude(username="yessin").order_by("username"),
        "notice": request.session.pop("manage_notice", ""),
        "error": error,
        "selected": selected,
    })


@never_cache
@require_http_methods(["GET"])
def dashboard(request):
    denied = owner_only(request)
    return denied or page(request)


@never_cache
@require_POST
def change_password(request, pk):
    denied = owner_only(request)
    if denied:
        return denied
    user = managed_user(pk)
    password = request.POST.get("password", "")
    try:
        validate_password(password, user)
    except ValidationError as exc:
        return page(request, exc.messages[0])
    user.set_password(password)
    user.save(update_fields=["password"])
    request.session["manage_notice"] = f"Mot de passe de {user.username} modifié."
    return redirect("/manage/")


@never_cache
@require_POST
@transaction.atomic
def delete_user(request, pk):
    denied = owner_only(request)
    if denied:
        return denied
    user = managed_user(pk)
    if request.POST.get("confirmation", "").strip().lower() != user.username.lower():
        return page(request, f"Pour supprimer {user.username}, saisis exactement son identifiant.", user.pk)
    username = user.username
    user.delete()
    request.session["manage_notice"] = f"Compte {username} supprimé avec ses données."
    return redirect("/manage/")
