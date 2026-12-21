from datetime import date
from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.http import Http404, HttpResponse, JsonResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_POST

from .equipment import allowed, normalized_photo
from .models import Measurement


def list_measurements():
    return [
        {"date": m.date.isoformat(), "kg": float(m.kg) if m.kg is not None else None, "photo": m.has_photo}
        for m in Measurement.objects.defer("photo").order_by("date")
    ]


@never_cache
@require_POST
@transaction.atomic
def save(request):
    if not allowed(request):
        return JsonResponse({"error": "Connecte-toi de nouveau."}, status=401)
    try:
        when = date.fromisoformat(request.POST["date"])
        if when > timezone.localdate():
            raise ValueError
        if request.POST.get("delete") == "1":
            Measurement.objects.filter(date=when).delete()
            return JsonResponse({"measurements": list_measurements()})
        raw = request.POST.get("kg", "").strip()
        kg = Decimal(raw.replace(",", ".")) if raw else None
        if kg is not None and (not kg.is_finite() or not 0 < kg < 1000 or kg.as_tuple().exponent < -2):
            raise ValueError
    except (InvalidOperation, ValueError, KeyError):
        return JsonResponse({"error": "Valeur incorrecte. Vérifie les champs."}, status=400)
    entry = Measurement.objects.select_for_update().filter(date=when).first() or Measurement(date=when)
    entry.kg = kg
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
    if entry.kg is None and not entry.has_photo:
        return JsonResponse({"error": "Ajoute un poids ou une photo."}, status=400)
    entry.save()
    return JsonResponse({"measurements": list_measurements()})


@never_cache
def image(request, day):
    if not allowed(request):
        raise Http404
    try:
        when = date.fromisoformat(day)
    except ValueError:
        raise Http404
    entry = get_object_or_404(Measurement, date=when, has_photo=True)
    return HttpResponse(bytes(entry.photo), content_type="image/webp")
