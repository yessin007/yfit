import json
import math
import hashlib
import re
from datetime import date, datetime, timedelta, timezone as utc_zone
from uuid import UUID
from pathlib import Path

from django.conf import settings
from django.contrib.auth import authenticate, login, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.cache import cache
from django.db import transaction, IntegrityError
from django.db.models import Prefetch
from django.http import HttpResponse, JsonResponse
from django.shortcuts import render, redirect
from django.middleware.csrf import get_token
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods

from .catalog import PLANS, WEEK
from .accounts import account
from .equipment import allowed, catalogue, gym_config, machine_part
from .models import (AccountAppliedAction as AppliedAction, AccountDay as Day,
                     AccountEntry as Entry, AccountSchedule as Schedule,
                     AccountWeeklyCycle as WeeklyCycle, AccountFavorite as Favorite,
                     AccountMachineNote as MachineNote)
from .measurements import list_measurements, profile_height


def health(request):
    # Render polls this frequently. Keep Neon idle between real requests.
    return HttpResponse("ok")


def worker(request):
    return HttpResponse((Path(settings.BASE_DIR) / "sw.js").read_text(),
                        content_type="application/javascript", headers={"Cache-Control": "no-cache"})


@never_cache
def signin(request):
    if allowed(request):
        return redirect("/")
    error = ""
    if request.method == "POST":
        key = auth_rate_key(request, "login")
        if cache.get(key, 0) >= 10:
            error = "Réessaie dans quelques minutes."
        else:
            username = request.POST.get("username", "yessin").strip().lower()
            user = authenticate(request, username=username, password=request.POST.get("password", ""))
            if user:
                cache.delete(key)
                login(request, user)
                return redirect("/")
            cache.add(key, 0, timeout=600)
            cache.incr(key)
            error = "Identifiants incorrects."
    return render(request, "login.html", {"error": error, "username": request.POST.get("username", "")})


def auth_rate_key(request, purpose):
    address = request.META.get("REMOTE_ADDR", "unknown")
    digest = hashlib.sha256(address.encode()).hexdigest()[:20]
    return f"auth:{purpose}:{digest}"


@never_cache
def register(request):
    if allowed(request):
        return redirect("/")
    error = ""
    username = ""
    if request.method == "POST":
        key = auth_rate_key(request, "register")
        username = request.POST.get("username", "").strip().lower()
        password = request.POST.get("password", "")
        if cache.get(key, 0) >= 5:
            error = "Réessaie dans quelques minutes."
        elif not re.fullmatch(r"[a-z0-9._-]{3,30}", username):
            error = "Choisis un identifiant de 3 à 30 caractères : lettres, chiffres, point ou tiret."
        elif get_user_model().objects.filter(username__iexact=username).exists():
            error = "Cet identifiant est déjà pris."
        elif password != request.POST.get("confirm", ""):
            error = "Les mots de passe ne correspondent pas."
        else:
            try:
                candidate = get_user_model()(username=username)
                validate_password(password, candidate)
                user = get_user_model().objects.create_user(username=username, password=password)
            except ValidationError as exc:
                error = exc.messages[0]
            except IntegrityError:
                error = "Cet identifiant est déjà pris."
            else:
                login(request, user)
                return redirect("/")
        cache.add(key, 0, timeout=600)
        cache.incr(key)
    return render(request, "login.html", {"error": error, "register": True, "username": username})


@never_cache
def home(request):
    if not allowed(request):
        return redirect("/login/")
    user = account(request)
    return render(request, "home.html", {
        "config": {"machines": catalogue(user), "plans": PLANS, "week": WEEK,
                   "local": settings.LOCAL, "gym": gym_config(), "username": user.username},
        "data": snapshot(user),
    })


def timestamp(dt):
    return int(dt.timestamp() * 1000) if dt else None


def snapshot(user):
    days = {}
    for d in Day.objects.filter(user=user).prefetch_related(Prefetch("entries", queryset=Entry.objects.order_by("id")), "routines"):
        days[d.date.isoformat()] = dict(
            plan=d.plan, machines=d.machines, elapsed=d.elapsed, started=timestamp(d.started),
            current=d.current, restUntil=timestamp(d.rest_until), treadmill=timestamp(d.treadmill),
            postponed=d.postponed,
            routines=[dict(id=r.pk, kind=r.kind, seconds=r.seconds)
                      for r in sorted(d.routines.all(), key=lambda r: r.pk)],
            entries=[{k: v for k, v in vars(e).items() if k not in ("_state", "day_id") and v is not None}
                     for e in d.entries.all()],
        )
    return {"height": profile_height(user), "measurements": list_measurements(user),
            "goals": {s.start.isoformat(): s.goal for s in Schedule.objects.filter(user=user).exclude(goal="")},
            "notes": dict(MachineNote.objects.filter(user=user).values_list("machine", "text")),
            "favorites": list(Favorite.objects.filter(user=user).values_list("machine", flat=True)),
            "days": days, "schedule": {s.start.isoformat(): s.plan for s in Schedule.objects.filter(user=user)},
            "cycles": [dict(start=c.start.isoformat(), monday=c.monday.isoformat(), goal=c.goal,
                            days=c.days, off=c.off) for c in WeeklyCycle.objects.filter(user=user).order_by("start")],
            "today": timezone.localdate().isoformat(), "now": timestamp(timezone.now())}


class Invalid(Exception):
    pass


def number(data, key, low, high, whole=False):
    n = data.get(key)
    if type(n) not in (float, int) or not low <= n <= high or not math.isfinite(n) or (whole and n != int(n)):
        raise Invalid("Valeur incorrecte. Vérifie les champs.")
    return int(n) if whole else round(n, 2)


def get_machine(data, user):
    m = data.get("machine")
    if not machine_part(m, user):
        raise Invalid("Machine inconnue.")
    return m


def log_entry(day, data, user):
    machine = get_machine(data, user)
    if "id" in data:
        entry = day.entries.filter(pk=number(data, "id", 1, 2**53, True)).first()
        if not entry:
            raise Invalid("Séance modifiée sur un autre appareil.")
    else:
        entry = Entry(day=day)
    if machine_part(machine, user) == "Cardio":
        entry.kg = entry.reps = entry.rest = None
        entry.seconds = number(data, "seconds", 1, 86400, True)
        entry.speed = number(data, "speed", 0, 50)
        entry.km = number(data, "km", 0, 500)
        entry.slope = number(data, "slope", -10, 50)
        entry.kcal = number(data, "kcal", 0, 10000, True) if data.get("kcal") is not None else None
    else:
        entry.seconds = entry.speed = entry.km = entry.slope = entry.kcal = None
        entry.kg = number(data, "kg", 0, 2000)
        entry.reps = number(data, "reps", 1, 999, True)
        entry.rest = number(data, "rest", 0, 900, True)
    entry.machine = machine
    entry.save()


@transaction.atomic
def update(user, data):
    if not isinstance(data, dict):
        raise Invalid("Données invalides.")
    if "requestId" in data:
        _, created = AppliedAction.objects.get_or_create(user=user, key=UUID(str(data["requestId"])))
        if not created:
            return
    if data["action"] == "note":
        machine = get_machine(data, user)
        text = data["text"]
        if not isinstance(text, str) or len(text) > 240:
            raise Invalid("Données invalides.")
        if text.strip():
            MachineNote.objects.update_or_create(user=user, machine=machine, defaults={"text": text.strip()})
        else:
            MachineNote.objects.filter(user=user, machine=machine).delete()
        return
    if data["action"] == "favorite":
        machine = get_machine(data, user)
        if data.get("enabled") is True:
            Favorite.objects.get_or_create(user=user, machine=machine)
        else:
            Favorite.objects.filter(user=user, machine=machine).delete()
        return
    when = date.fromisoformat(data["date"])
    action = data["action"]
    now = timezone.now()
    if action == "week":
        week = data["week"]
        goal = data["goal"]
        if (when < timezone.localdate() or goal not in ("muscle", "balanced", "endurance")
                or not isinstance(week, list) or len(week) != 7
                or not all(isinstance(p, str) and p in PLANS for p in week)):
            raise Invalid("Programme inconnu.")
        if "days" in data or "off" in data:
            days, off = data.get("days"), data.get("off")
            if (not isinstance(days, list) or len(days) != len(set(days))
                    or not all(type(i) is int and 0 <= i < 7 for i in days)
                    or not isinstance(off, list) or len(off) != 7
                    or not all(p in ("rest", "run", "stretch") for p in off)):
                raise Invalid("Programme inconnu.")
            monday = when - timedelta(days=when.weekday())
            WeeklyCycle.objects.update_or_create(user=user, start=when, defaults={
                "monday": monday, "goal": goal, "days": sorted(days), "off": off
            })
        for i in range(7):
            start = when + timedelta(days=i)
            Schedule.objects.update_or_create(user=user, start=start, defaults={
                "plan": week[start.weekday()], "goal": goal if not i else ""
            })
        return
    if "requestId" in data and data.get("at") is not None:
        ms = number(data, "at", 0, 10**13, True)
        now = min(now, datetime.fromtimestamp(ms / 1000, tz=utc_zone.utc))
    day, _ = Day.objects.select_for_update().get_or_create(user=user, date=when)

    if action in ("log", "duration", "clear_session", "routine") and when > timezone.localdate():
        raise Invalid("Choisis aujourd’hui ou une date passée pour enregistrer ta séance.")
    if action == "routine":
        if data["kind"] not in ("warm", "stretch", "legs", "hips", "posterior", "floor"):
            raise Invalid("Données invalides.")
        day.routines.create(kind=data["kind"], seconds=number(data, "seconds", 1, 1800, True))
        return
    if action == "remove_routine":
        day.routines.filter(pk=number(data, "id", 1, 2**53, True)).delete()
        return
    if action == "log":
        log_entry(day, data, user)
        return
    if action in ("duration", "clear_session"):
        if day.active:
            raise Invalid("Termine la séance en cours.")
        if action == "clear_session":
            if (data["ids"] != list(day.entries.values_list("id", flat=True))
                    or data.get("routines", []) != list(day.routines.order_by("id").values_list("id", flat=True))
                    or data["elapsed"] != day.elapsed):
                raise Invalid("Séance modifiée sur un autre appareil.")
            day.entries.all().delete()
            day.routines.all().delete()
            day.elapsed = 0
        else:
            day.elapsed = number(data, "elapsed", 0, 86400, True)
    elif action == "reset_plan":
        if not day.postponed:
            day.machines = None
        day.plan, day.postponed = "", False
    elif action == "postpone":
        if (when != timezone.localdate() or day.active or day.started or day.entries.exists()
                or day.routines.exists() or type(data.get("shift")) is not bool):
            raise Invalid("Séance déjà commencée.")
        day.plan, day.postponed = "rest", data["shift"]
    elif action == "plan":
        plan = data["plan"]
        if not isinstance(plan, str) or plan not in PLANS:
            raise Invalid("Programme inconnu.")
        if data.get("repeat") is True:
            Schedule.objects.update_or_create(user=user, start=when, defaults={"plan": plan})
        day.plan, day.machines, day.postponed = plan, None, False
    elif action == "custom":
        ids = data["machines"]
        if (not isinstance(ids, list) or not ids or not all(isinstance(m, str) for m in ids)
                or not set(ids).issubset(catalogue(user))):
            raise Invalid("Sélectionne au moins une machine.")
        if "plan" in data:
            plan = data["plan"]
            if not isinstance(plan, str) or plan not in PLANS or plan == "rest":
                raise Invalid("Programme inconnu.")
            day.plan = plan
        day.machines = list(dict.fromkeys(ids))
        day.postponed = False
    elif action == "remove":
        entry_id = number(data, "id", 1, 2**53, True)
        day.entries.filter(pk=entry_id).delete()
        day.rest_until = None
    elif action == "start":
        machine = get_machine(data, user)
        if day.treadmill and machine != day.current:
            raise Invalid("Enregistre ou annule le cardio avant de changer de machine.")
        if when > timezone.localdate():
            raise Invalid("Choisis aujourd’hui ou une date passée pour enregistrer ta séance.")
        if Day.objects.filter(user=user, active=True).exclude(date=when).exists():
            raise Invalid("Termine la séance en cours avant de changer de jour.")
        day.current = machine
        day.started = day.started or now
        day.active = True
    else:
        if not day.active:
            raise Invalid("Séance terminée. Actualise la page.")
        cardio = machine_part(day.current, user) == "Cardio"
        if "machine" in data and data["machine"] != day.current:
            raise Invalid("Séance modifiée sur un autre appareil.")
        if action == "finish":
            if day.treadmill:
                raise Invalid("Enregistre ou annule le cardio avant de terminer.")
            day.elapsed += max(0, int((now - day.started).total_seconds()))
            day.active, day.current, day.started, day.rest_until = False, "", None, None
        elif action == "rest":
            seconds = number(data, "seconds", 0, 900, True)
            day.rest_until = now + timedelta(seconds=seconds) if seconds else None
        elif action == "set":
            if day.current != get_machine(data, user) or cardio:
                raise Invalid("Sélectionne une machine de musculation.")
            rest = number(data, "rest", 0, 900, True)
            day.entries.create(machine=day.current, kg=number(data, "kg", 0, 2000),
                               reps=number(data, "reps", 1, 999, True), rest=rest)
            day.rest_until = now + timedelta(seconds=rest) if rest else None
        elif cardio and action == "run":
            day.treadmill = day.treadmill or now
            day.rest_until = None
        elif cardio and action == "cancel":
            day.treadmill = None
        elif cardio and action == "cardio":
            seconds = number(data, "seconds", 1, 86400, True)
            speed = number(data, "speed", 0, 50)
            day.entries.create(machine=day.current, seconds=seconds, speed=speed,
                               km=number(data, "km", 0, 500), slope=number(data, "slope", -10, 50),
                               kcal=number(data, "kcal", 0, 10000, True) if data.get("kcal") is not None else None)
            day.treadmill = None
        else:
            raise Invalid("Action indisponible.")
    day.save()


@never_cache
@require_http_methods(["GET", "POST"])
def api(request):
    if not allowed(request):
        return JsonResponse({"error": "Connecte-toi de nouveau."}, status=401)
    if request.method == "POST":
        try:
            update(account(request), json.loads(request.body))
        except Invalid as exc:
            return JsonResponse({"error": str(exc)}, status=400)
        except (KeyError, TypeError, ValueError, OverflowError):
            return JsonResponse({"error": "Données invalides."}, status=400)
        except IntegrityError:
            return JsonResponse({"error": "Une séance est déjà ouverte. Actualise la page."}, status=409)
    return JsonResponse({**snapshot(account(request)), "token": get_token(request)})


def offline_shell(request):
    return render(request, "home.html", {"config": {}, "data": {}, "offline": True})
