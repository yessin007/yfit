from datetime import date
from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.http import Http404, HttpResponse, JsonResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_POST

from .equipment import allowed, normalized_photo
from .accounts import account
from .models import AccountMeasurement as Measurement, AccountProfile as Profile


def profile_height(user):
    height = Profile.objects.filter(user=user).values_list("height_cm", flat=True).first()
    return float(height) if height is not None else None


def decimal_field(raw, upper):
    if not raw.strip():
        return None
    value = Decimal(raw.strip().replace(",", "."))
    if not value.is_finite() or not 0 < value < upper or value.as_tuple().exponent < -2:
        raise ValueError
    return value


def list_measurements(user):
    return [
        {"date": m.date.isoformat(), "kg": float(m.kg) if m.kg is not None else None, "photo": m.has_photo,
         "muscle": float(m.muscle_kg) if m.muscle_kg is not None else None,
         "fat": float(m.fat_pct) if m.fat_pct is not None else None}
        for m in Measurement.objects.filter(user=user).defer("photo").order_by("date")
    ]


def response(user):
    return JsonResponse({"measurements": list_measurements(user), "height": profile_height(user)})


@never_cache
@require_POST
@transaction.atomic
def save(request):
    if not allowed(request):
        return JsonResponse({"error": "Connecte-toi de nouveau."}, status=401)
    user = account(request)
    try:
        when = date.fromisoformat(request.POST["date"])
        if when > timezone.localdate():
            raise ValueError
        if request.POST.get("delete") == "1":
            Measurement.objects.filter(user=user, date=when).delete()
            return response(user)
        entry = Measurement.objects.select_for_update().filter(user=user, date=when).first() or Measurement(user=user, date=when)
        for key, field, limit in (("kg", "kg", 1000), ("muscle", "muscle_kg", 1000), ("fat", "fat_pct", 100)):
            if key in request.POST:
                setattr(entry, field, decimal_field(request.POST[key], limit))
        if entry.kg and entry.muscle_kg and entry.muscle_kg > entry.kg:
            raise ValueError
        height = decimal_field(request.POST.get("height", ""), 300)
    except (InvalidOperation, ValueError, KeyError):
        return JsonResponse({"error": "Valeur incorrecte. Vérifie les champs."}, status=400)
    if request.POST.get("remove_photo") == "1":
        entry.photo = None
    if upload := request.FILES.get("photo"):
        if upload.size > 5 * 1024 * 1024:
            return JsonResponse({"error": "Choisis une photo de moins de 5 Mo."}, status=400)
        try:
            entry.photo = normalized_photo(upload)
        except ValueError:
            return JsonResponse({"error": "Photo illisible."}, status=400)
    entry.has_photo = bool(entry.photo)
    if entry.kg or entry.muscle_kg or entry.fat_pct or entry.has_photo:
        entry.save()
    elif not entry._state.adding or "height" not in request.POST or height == profile_height(user):
        return JsonResponse({"error": "Ajoute une mesure ou une photo."}, status=400)
    if "height" in request.POST:
        Profile.objects.update_or_create(user=user, defaults={"height_cm": height})
    return response(user)


@never_cache
def image(request, day):
    if not allowed(request):
        raise Http404
    try:
        when = date.fromisoformat(day)
    except ValueError:
        raise Http404
    entry = get_object_or_404(Measurement, user=account(request), date=when, has_photo=True)
    return HttpResponse(bytes(entry.photo), content_type="image/webp")
