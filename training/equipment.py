from io import BytesIO

from django.conf import settings
from django.http import FileResponse, Http404, HttpResponse, JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_POST
from PIL import Image, ImageOps

from .catalog import MACHINES, MUSCLES
from .gym import GYM_EXERCISES, GYM_PHOTOS
from .models import PersonalMachine


def personal_key(key):
    if not isinstance(key, str) or not key.startswith("mine_"):
        return None
    digits = key[5:]
    if digits.isascii() and digits.isdigit() and not digits.startswith("0") and len(digits) <= 18:
        return int(digits)
    return None


def machine_part(key):
    if isinstance(key, str) and key in MACHINES:
        return MACHINES[key][1]
    pk = personal_key(key)
    if pk:
        return PersonalMachine.objects.filter(pk=pk).values_list("muscle", flat=True).first()


def catalogue():
    return {
        **MACHINES,
        **{m.key: (m.name, m.muscle, "Perso") for m in PersonalMachine.objects.defer("photo")},
    }


def allowed(request):
    return settings.LOCAL or (request.user.is_authenticated and request.user.username == "yessin")


def gym_config():
    return {
        "ids": list(GYM_PHOTOS),
        "exercises": list(GYM_EXERCISES),
        "photos": settings.LOCAL and (settings.BASE_DIR / "tsawer").is_dir(),
    }


@never_cache
def gym_photo(request, key):
    if not settings.LOCAL or key not in GYM_PHOTOS:
        raise Http404
    path = settings.BASE_DIR / "tsawer" / (GYM_PHOTOS[key] + ".jpeg")
    try:
        return FileResponse(path.open("rb"), content_type="image/jpeg")
    except FileNotFoundError:
        raise Http404


@never_cache
@require_POST
def create_machine(request):
    if not allowed(request):
        return JsonResponse({"error": "Connecte-toi de nouveau."}, status=401)
    name = request.POST.get("name", "").strip()
    muscle = request.POST.get("muscle")
    upload = request.FILES.get("photo")
    if not 1 <= len(name) <= 60 or muscle not in MUSCLES or not name.isprintable():
        return JsonResponse({"error": "Vérifie le nom et le muscle."}, status=400)
    if not upload or upload.size > 5 * 1024 * 1024:
        return JsonResponse({"error": "Choisis une photo de moins de 5 Mo."}, status=400)
    try:
        photo = normalized_photo(upload)
    except ValueError:
        return JsonResponse({"error": "Photo illisible."}, status=400)
    machine = PersonalMachine.objects.create(name=name, muscle=muscle, photo=photo)
    return JsonResponse({"key": machine.key, "machine": [name, muscle, "Perso"]}, status=201)


@never_cache
def photo(request, pk):
    if not allowed(request) or pk >= 10**18:
        raise Http404
    machine = get_object_or_404(PersonalMachine, pk=pk)
    return HttpResponse(bytes(machine.photo), content_type="image/webp")


def normalized_photo(upload):
    output = BytesIO()
    try:
        with Image.open(upload, formats=("JPEG", "PNG", "WEBP")) as img:
            if img.width * img.height > 20000000:
                raise ValueError
            img.thumbnail((800, 800))
            image = ImageOps.exif_transpose(img).convert("RGB")
            image.info.clear()
            image.save(output, format="WEBP", quality=85)
    except (OSError, ValueError, Image.DecompressionBombError, SyntaxError):
        raise ValueError("Photo illisible.")
    return output.getvalue()
