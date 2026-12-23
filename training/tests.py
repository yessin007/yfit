from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth.models import User
from django.test import Client, TestCase, override_settings
from django.utils import timezone

from .catalog import MACHINES
from .gym import GYM_EXERCISES, GYM_PHOTOS
from .models import (AccountDay as Day, AccountEntry as Entry,
                     AccountSchedule as Schedule, AccountWeeklyCycle as WeeklyCycle)


@override_settings(LOCAL=True)
class TrainingTests(TestCase):
    def test_library_selection_preserves_logged_sets_and_week(self):
        self.post("log", machine="leg", kg=40, reps=8, rest=60)
        ids = ["chest", "pec", "arm_extension"]
        result = self.post("custom", plan="chest", machines=ids)
        day = result["days"][self.date]
        self.assertEqual((day["plan"], day["machines"]), ("chest", ids))
        self.assertEqual(day["entries"][0]["machine"], "leg")
        self.assertFalse(Schedule.objects.exists())
        self.post("custom", status=400, plan="unknown", machines=["curl"])
        self.assertEqual(Day.objects.get().machines, ids)
        for kind in ("legs", "stretch", "floor", "posterior", "hips"):
            self.post("routine", kind=kind, seconds=80)
        self.assertEqual(Day.objects.get().routines.count(), 5)

    def setUp(self):
        self.date = timezone.localdate().isoformat()

    def post(self, action, status=200, **details):
        body = {"date": self.date, "action": action, **details}
        response = self.client.post("/api/", body, content_type="application/json")
        self.assertEqual(response.status_code, status, response.content)
        return response.json()

    def test_routine_log_and_cleanup(self):
        from uuid import uuid4

        token = str(uuid4())
        for _ in range(2):
            result = self.post("routine", kind="warm", seconds=360, requestId=token)
        day = result["days"][self.date]
        self.assertEqual(len(day["routines"]), 1)
        self.assertEqual(day["routines"][0]["seconds"], 360)
        self.assertEqual(day["entries"], [])
        self.assertIsNone(day["started"])
        self.post("routine", kind="legs", seconds=80)
        self.post("remove_routine", id=day["routines"][0]["id"])
        self.post("clear_session", elapsed=0, ids=[], status=400)
        remaining = Day.objects.get().routines.get()
        self.assertEqual(remaining.kind, "legs")
        result = self.post("clear_session", elapsed=0, ids=[], routines=[remaining.id])
        self.assertEqual(result["days"][self.date]["routines"], [])

    def test_routine_checks(self):
        self.post("routine", kind="stretch", seconds=0, status=400)
        self.post("routine", kind="unknown", seconds=20, status=400)
        future = (timezone.localdate() + timedelta(days=1)).isoformat()
        self.post("routine", date=future, kind="warm", seconds=50, status=400)
        self.assertFalse(Day.objects.exists())

    def test_manual_log_corrections_and_date_boundaries(self):
        past = (timezone.localdate() - timedelta(days=1)).isoformat()
        future = (timezone.localdate() + timedelta(days=1)).isoformat()
        details = dict(machine="leg", kg=32.5, reps=8, rest=60)
        self.post("log", date=future, status=400, **details)
        self.post("log", date=past, **details)
        entry = Entry.objects.get()
        self.post("log", id=entry.pk, status=400, **details)
        self.post("log", date=past, id=entry.pk, machine="runner",
                  seconds=600, speed=9, km=1.5, slope=2)
        entry.refresh_from_db()
        self.assertIsNone(entry.kg)
        self.assertEqual(entry.seconds, 600)
        self.assertFalse(entry.day.active)
        self.post("log", date=past, id=entry.pk, **details)
        entry.refresh_from_db()
        self.assertIsNone(entry.seconds)
        self.assertEqual(entry.reps, 8)
        self.assertEqual(Entry.objects.count(), 1)

    def test_clear_session_preserves_plan_and_guards_live_and_stale_logs(self):
        self.post("plan", plan="legs", repeat=True)
        self.post("custom", machines=["leg"])
        self.post("duration", elapsed=2400)
        self.post("log", machine="leg", kg=50, reps=12, rest=90)
        self.post("clear_session", ids=[], elapsed=2400, status=400)
        ids = [Entry.objects.get().pk]
        self.post("clear_session", ids=ids, elapsed=2400)
        day = Day.objects.get()
        self.assertEqual((day.elapsed, day.plan, day.machines), (0, "legs", ["leg"]))
        self.assertFalse(day.entries.exists())
        self.post("start", machine="leg")
        self.post("clear_session", ids=[], elapsed=0, status=400)
        self.post("duration", elapsed=60, status=400)
        self.post("set", machine="leg", kg=50, reps=12, rest=90)
        self.post("reset_plan")
        day.refresh_from_db()
        self.assertEqual(day.plan, "")
        self.assertIsNone(day.machines)
        self.assertEqual(day.entries.count(), 1)
        self.assertEqual(Schedule.objects.get().plan, "legs")

    def test_schedule_and_custom_selection(self):
        self.post("plan", plan="legs", repeat=True)
        self.post("custom", machines=["leg", "leg", "curl"])
        self.assertEqual(Schedule.objects.get().plan, "legs")
        self.assertEqual(Day.objects.get().machines, ["leg", "curl"])
        self.post("plan", plan="rest", repeat=False)
        self.assertIsNone(Day.objects.get().machines)
        self.assertEqual(Schedule.objects.get().plan, "legs")

    def test_save_reload_and_finish(self):
        now = timezone.now()
        with patch("training.views.timezone.now", return_value=now):
            self.post("start", machine="chest")
            result = self.post("set", machine="chest", kg=42.5, reps=11, rest=90)
            self.assertEqual(result["days"][self.date]["restUntil"], int(now.timestamp()*1000)+90000)
        with patch("training.views.timezone.now", return_value=now+timedelta(seconds=33)):
            self.post("start", machine="shoulder")
            self.post("rest", seconds=0)
            result = self.client.get("/api/").json()["days"][self.date]
            self.assertEqual(result["entries"][0]["kg"], 42.5)
            self.assertIsNone(result["restUntil"])
            self.post("finish")
        self.assertEqual(Day.objects.get().elapsed, 33)
        self.post("plan", plan="pull")
        self.assertEqual(Entry.objects.count(), 1)
        self.post("remove", id=Entry.objects.get().id)
        self.assertFalse(Entry.objects.exists())

    def test_treadmill(self):
        self.post("start", machine="runner")
        self.post("run")
        self.post("finish", 400)
        self.post("cardio", seconds=600, speed=6, slope=2, km=1, kcal=84)
        self.post("finish")
        entry = Entry.objects.get()
        self.assertEqual((entry.seconds, entry.km, entry.slope, entry.kcal), (600, 1, 2, 84))
        self.assertIsNone(entry.day.treadmill)

    def test_treadmill_calories_are_optional_and_validated(self):
        self.post("start", machine="runner")
        self.post("cardio", seconds=300, speed=6, slope=0, km=.5)
        self.assertIsNone(Entry.objects.get().kcal)
        for value in (-1, 10001, 1.5, "80"):
            self.post("cardio", 400, seconds=300, speed=6, slope=0, km=.5, kcal=value)
        self.assertEqual(Entry.objects.count(), 1)
        entry = Entry.objects.get()
        self.post("log", id=entry.pk, machine="runner", seconds=300, speed=6,
                  slope=0, km=.5, kcal=42)
        entry.refresh_from_db()
        self.assertEqual(entry.kcal, 42)

    def test_invalid_requests_do_not_write(self):
        self.post("custom", 400, machines=["unknown"])
        self.post("plan", 400, plan="<script>")
        self.post("start", 400, machine="chest", date="2099-01-01")
        self.assertFalse(Day.objects.exists())
        self.post("start", machine="chest")
        self.post("start", 400, machine="chest", date="2020-01-01")
        for value in [False, -3, 0, 3.5, 1000, "4"]:
            self.post("set", 400, machine="chest", kg=10, reps=value, rest=90)
        self.post("set", 400, machine="leg", kg=10, reps=10, rest=30)
        self.assertFalse(Entry.objects.exists())

    @override_settings(LOCAL=False)
    def test_private_deployment(self):
        self.assertRedirects(self.client.get("/"), "/login/")
        self.assertEqual(self.client.get("/api/").status_code, 401)
        User.objects.create_user(username="yessin", password="test-password")
        self.client.post("/login/", {"password": "test-password"})
        self.assertEqual(self.client.get("/api/").status_code, 200)
        self.client.post("/logout/")
        self.assertEqual(self.client.get("/api/").status_code, 401)

    def test_catalogue(self):
        from django.contrib.staticfiles.finders import find
        for machine in MACHINES:
            self.assertTrue(find(f"machines/{machine}.webp"), machine)
        self.assertContains(self.client.get("/"), "YFit")
        self.assertEqual(self.client.get("/sw.js").status_code, 200)

    def test_gym_equipment_and_original_catalogue_can_both_be_logged(self):
        config = self.client.get("/").context["config"]
        self.assertCountEqual(config["gym"]["ids"], GYM_PHOTOS)
        ids = [*GYM_EXERCISES, "arm_extension"]
        self.post("custom", plan="full", machines=ids)
        for key in ids:
            self.post("log", machine=key, kg=0, reps=8, rest=60)
        self.assertEqual(list(Entry.objects.values_list("machine", flat=True)), ids)

    def test_reference_photos_are_not_served(self):
        self.assertEqual(self.client.get("/gym-photos/chest/").status_code, 404)
        self.assertNotIn("photos", self.client.get("/").context["config"]["gym"])

    def test_all_cardio_models_keep_their_own_log(self):
        for key, (_, muscle, series) in MACHINES.items():
            if muscle != "Cardio":
                continue
            with self.subTest(machine=key):
                self.post("start", machine=key)
                self.post("set", 400, machine=key, kg=3, reps=2, rest=10)
                self.post("cardio", seconds=600, speed=6, slope=0, km=1)
                self.assertEqual(Entry.objects.last().machine, key)

    def test_favorites(self):
        self.post("favorite", machine="unknown", enabled=True, status=400)
        for _ in range(2):
            self.post("favorite", machine="pure_hack_squat", enabled=True)
        self.assertEqual(self.client.get("/api/").json()["favorites"], ["pure_hack_squat"])
        self.assertEqual(self.post("favorite", machine="pure_hack_squat", enabled=False)["favorites"], [])
        self.assertFalse(Day.objects.exists())

    def test_photo_and_personal_machine(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        from django.contrib.staticfiles.finders import find
        from pathlib import Path
        photo = SimpleUploadedFile("test.webp", Path(find("machines/chest.webp")).read_bytes())
        response = self.client.post("/api/machines/", {"name": "Presse A", "muscle": "Jambes", "photo": photo})
        self.assertEqual(response.status_code, 201)
        key = response.json()["key"]
        url = "/photos/" + key[5:] + "/"
        img = self.client.get(url)
        self.assertEqual(img["Content-Type"], "image/webp")
        self.assertIn("no-store", img["Cache-Control"])
        self.post("custom", machines=[key])
        self.post("favorite", machine=key, enabled=True)
        self.post("start", machine=key)
        self.post("set", machine=key, kg=30, reps=10, rest=45)
        self.assertEqual(Entry.objects.get().machine, key)
        self.assertContains(self.client.get("/"), "Presse A")
        with self.settings(LOCAL=False):
            self.assertEqual(self.client.get(url).status_code, 404)
            self.assertEqual(self.client.post("/api/machines/").status_code, 401)

    def test_reject_invalid_photo(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        photo = SimpleUploadedFile("test.jpg", b"invalid")
        result = self.client.post("/api/machines/", {"name": "Bike", "muscle": "Cardio", "photo": photo})
        self.assertEqual(result.status_code, 400)

    def test_machine_notes(self):
        result = self.post("note", machine="chest", text="Siège 4")
        self.assertEqual(result["notes"]["chest"], "Siège 4")
        self.post("note", machine="chest", text="x"*241, status=400)
        self.post("note", machine="chest", text="")
        self.assertEqual(self.client.get("/api/").json()["notes"], {})

    def test_week_schedule_preserves_one_off_days(self):
        self.post("plan", plan="legs")
        week = ["full", "rest", "cardio", "rest", "push", "pull", "rest"]
        self.post("week", week=week[:-1], goal="balanced", status=400)
        self.assertFalse(Schedule.objects.exists())
        self.post("week", week=week, goal="balanced")
        self.assertEqual(Schedule.objects.count(), 7)
        for schedule in Schedule.objects.all():
            self.assertEqual(schedule.plan, week[schedule.start.weekday()])
        self.assertEqual(Day.objects.get().plan, "legs")

    def test_week_cycle_saves_training_days_and_rest_choices(self):
        week = ["push", "rest", "pull", "stretch", "legs", "run", "shoulders"]
        off = ["rest", "rest", "rest", "stretch", "rest", "run", "rest"]
        self.post("week", week=week, goal="muscle", days=[0, 2, 4, 6], off=off)
        cycle = WeeklyCycle.objects.get()
        self.assertEqual((cycle.days, cycle.off, cycle.goal), ([0, 2, 4, 6], off, "muscle"))
        self.assertEqual(self.client.get("/api/").json()["cycles"][0]["days"], [0, 2, 4, 6])
        self.post("week", 400, week=week, goal="muscle", days=[0, 0], off=off)
        self.assertEqual(WeeklyCycle.objects.count(), 1)

    def test_skip_today_marks_workout_for_postponement_and_restores_it(self):
        self.post("custom", machines=["chest", "pec", "rope_pushdown"])
        result = self.post("postpone", shift=True)
        self.assertEqual(result["days"][self.date]["plan"], "rest")
        self.assertTrue(result["days"][self.date]["postponed"])
        self.assertEqual(result["days"][self.date]["machines"], ["chest", "pec", "rope_pushdown"])
        self.post("postpone", 400, shift="yes")
        result = self.post("reset_plan")
        self.assertEqual(result["days"][self.date]["plan"], "")
        self.assertFalse(result["days"][self.date]["postponed"])
        self.assertEqual(result["days"][self.date]["machines"], ["chest", "pec", "rope_pushdown"])

    def test_offline_actions_can_be_replayed(self):
        from uuid import uuid4
        start = int(timezone.now().timestamp() * 1000) - 300000
        actions = [
            ("start", dict(at=start, machine="chest")),
            ("set", dict(at=start + 30000, machine="chest", reps=8, kg=30, rest=60)),
            ("finish", dict(at=start + 120000, machine="chest")),
        ]
        for _, body in actions:
            body["requestId"] = str(uuid4())
        for _ in range(2):
            for action, body in actions:
                self.post(action, **body)
        self.assertEqual(Entry.objects.count(), 1)
        self.assertEqual(Day.objects.get().elapsed, 120)
        self.assertFalse(Day.objects.get().active)

    def test_failed_action_not_marked_as_synced(self):
        from uuid import uuid4
        request_id = str(uuid4())
        self.post("start", machine="chest")
        self.post("set", machine="leg", reps=8, kg=15, rest=40, requestId=request_id, status=400)
        self.post("set", machine="chest", reps=8, kg=15, rest=40, requestId=request_id)
        self.assertEqual(Entry.objects.count(), 1)

    def test_measurement_private_and_removable(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        from django.contrib.staticfiles.finders import find
        from pathlib import Path
        photo = SimpleUploadedFile("test.webp", Path(find("machines/chest.webp")).read_bytes())
        api = "/api/measurements/"
        url = f"/measurements/{self.date}/"
        result = self.client.post(api, {"date": self.date, "kg": "78,25", "photo": photo})
        self.assertEqual(result.json()["measurements"], [{"date": self.date, "kg": 78.25, "photo": True, "muscle": None, "fat": None}])
        self.assertIn("no-store", self.client.get(url)["Cache-Control"])
        self.assertNotContains(self.client.get("/offline/"), "78.25")
        with self.settings(LOCAL=False):
            self.assertEqual(self.client.get(url).status_code, 404)
            self.assertEqual(self.client.post(api, {"date": self.date, "delete": "1"}).status_code, 401)
        self.client.post(api, {"date": self.date, "kg": "78"})
        self.assertEqual(self.client.get(url).status_code, 200)
        self.client.post(api, {"date": self.date, "kg": "78", "remove_photo": "1"})
        self.assertEqual(self.client.get(url).status_code, 404)
        result = self.client.post(api, {"date": self.date, "delete": "1"})
        self.assertEqual(result.json()["measurements"], [])

    def test_profile_and_dated_composition(self):
        api = "/api/measurements/"
        response = self.client.post(api, {"date": self.date, "height": "182,5"})
        self.assertEqual(response.json(), {"height": 182.5, "measurements": []})
        result = self.client.post(api, {"date": self.date, "kg": "78.5", "muscle": "36,3", "fat": "17.55"})
        self.assertEqual(result.status_code, 200)
        # A client sending only weight must preserve the newer optional fields.
        self.client.post(api, {"date": self.date, "kg": "79"})
        snapshot = self.client.get("/api/").json()
        self.assertEqual(snapshot["height"], 182.5)
        self.assertEqual(snapshot["measurements"], [
            {"date": self.date, "kg": 79, "photo": False, "muscle": 36.3, "fat": 17.55}
        ])
        self.assertNotContains(self.client.get("/offline/"), "182.5")
        with self.settings(LOCAL=False):
            self.assertEqual(self.client.post(api, {"date": self.date, "height": 185}).status_code, 401)
            self.assertEqual(self.client.get("/api/").status_code, 401)
        deleted = self.client.post(api, {"date": self.date, "delete": "1"})
        self.assertEqual(deleted.json(), {"measurements": [], "height": 182.5})

    def test_invalid_profile_change_is_atomic(self):
        api = "/api/measurements/"
        self.client.post(api, {"date": self.date, "height": 180, "kg": 70})
        for invalid in [{"fat": 100}, {"fat": -1}, {"muscle": 71}, {"muscle": "NaN"},
                        {"height": "Infinity"}, {"height": 0}, {"height": 301}, {"muscle": "12.345"}]:
            result = self.client.post(api, {"date": self.date, "height": 181, **invalid})
            self.assertEqual(result.status_code, 400, invalid)
        snapshot = self.client.get("/api/").json()
        self.assertEqual(snapshot["height"], 180)
        self.assertIsNone(snapshot["measurements"][0]["muscle"])

    def test_invalid_weight(self):
        for kg in ["NaN", "0", "78.055", "Infinity", "", "-10"]:
            result = self.client.post("/api/measurements/", {"date": self.date, "kg": kg})
            self.assertEqual(result.status_code, 400, kg)

    def test_health_probe_does_not_wake_database(self):
        with self.assertNumQueries(0):
            self.assertEqual(self.client.get("/health/").content, b"ok")


@override_settings(LOCAL=False, SECURE_SSL_REDIRECT=False)
class AccountPrivacyTests(TestCase):
    def setUp(self):
        self.today = timezone.localdate().isoformat()
        self.alice = User.objects.create_user(username="alice", password="a-strong-password-123")
        self.bob = User.objects.create_user(username="bob", password="another-strong-password-123")

    def action(self, action, **fields):
        return self.client.post("/api/", {"action": action, "date": self.today, **fields},
                                content_type="application/json")

    def test_registration_login_and_validation(self):
        self.assertRedirects(self.client.get("/"), "/login/")
        self.assertContains(self.client.get("/register/"), "Crée ton compte")
        invalid = self.client.post("/register/", {"username": "Alice", "password": "short", "confirm": "short"})
        self.assertContains(invalid, "déjà pris")
        invalid = self.client.post("/register/", {"username": "newcomer", "password": "short", "confirm": "short"})
        self.assertContains(invalid, "12")
        created = self.client.post("/register/", {"username": "NewComer", "password": "a-strong-password-123",
                                                    "confirm": "a-strong-password-123"})
        self.assertRedirects(created, "/")
        self.assertEqual(self.client.get("/").context["config"]["username"], "newcomer")
        self.client.post("/logout/")
        self.assertRedirects(self.client.post("/login/", {"username": "newcomer",
                                                            "password": "a-strong-password-123"}), "/")

    def test_journal_and_personal_data_are_isolated(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        from django.contrib.staticfiles.finders import find
        from pathlib import Path
        self.client.force_login(self.alice)
        self.assertEqual(self.action("log", machine="chest", kg=30, reps=8, rest=60).status_code, 200)
        self.assertEqual(self.action("favorite", machine="chest", enabled=True).status_code, 200)
        self.assertEqual(self.action("note", machine="chest", text="Alice only").status_code, 200)
        self.assertEqual(self.action("plan", plan="legs").status_code, 200)
        self.assertEqual(self.action("start", machine="chest").status_code, 200)
        photo = SimpleUploadedFile("machine.webp", Path(find("machines/chest.webp")).read_bytes())
        mine = self.client.post("/api/machines/", {"name": "Alice machine", "muscle": "Pectoraux", "photo": photo})
        self.assertEqual(mine.status_code, 201, mine.content)
        machine_key = mine.json()["key"]
        self.assertEqual(self.client.post("/api/measurements/", {"date": self.today, "kg": "70",
            "photo": SimpleUploadedFile("body.webp", Path(find("machines/chest.webp")).read_bytes())}).status_code, 200)
        self.client.force_login(self.bob)
        data = self.client.get("/api/").json()
        self.assertEqual(data["days"], {})
        self.assertEqual(data["favorites"], [])
        self.assertEqual(data["notes"], {})
        self.assertEqual(data["schedule"], {})
        self.assertEqual(data["measurements"], [])
        self.assertNotIn(machine_key, self.client.get("/").context["config"]["machines"])
        self.assertEqual(self.client.get(f"/photos/{machine_key[5:]}/").status_code, 404)
        self.assertEqual(self.client.get(f"/measurements/{self.today}/").status_code, 404)
        self.assertEqual(self.action("log", machine=machine_key, kg=20, reps=8, rest=60).status_code, 400)
        self.assertEqual(self.action("favorite", machine=machine_key, enabled=True).status_code, 400)
        self.assertEqual(self.action("start", machine="chest").status_code, 200)
        self.assertEqual(self.action("log", machine="chest", kg=12, reps=6, rest=30).status_code, 200)
        self.assertEqual(Day.objects.count(), 2)
        self.client.force_login(self.alice)
        self.assertEqual(len(self.client.get("/api/").json()["days"][self.today]["entries"]), 1)

    def test_only_yessin_can_manage_accounts_and_change_passwords(self):
        owner = User.objects.create_user(username="yessin", password="owner-password-123")
        bob_client = Client()
        bob_client.force_login(self.bob)
        self.assertRedirects(self.client.get("/manage/"), "/login/")
        self.client.force_login(self.alice)
        self.assertEqual(self.client.get("/manage/").status_code, 403)
        self.assertEqual(self.client.post(f"/manage/{self.bob.pk}/password/",
                                          {"password": "new-password-123"}).status_code, 403)
        self.client.force_login(owner)
        self.assertContains(self.client.get("/manage/"), "alice")
        self.assertNotContains(self.client.get("/manage/"), "owner-password-123")
        weak = self.client.post(f"/manage/{self.bob.pk}/password/", {"password": "short"})
        self.assertContains(weak, "12")
        self.assertRedirects(self.client.post(f"/manage/{self.bob.pk}/password/",
                                              {"password": "new-password-123"}), "/manage/")
        self.bob.refresh_from_db()
        self.assertTrue(self.bob.check_password("new-password-123"))
        self.assertFalse(self.bob.check_password("another-strong-password-123"))
        self.assertRedirects(bob_client.get("/"), "/login/")
        self.assertEqual(self.client.post(f"/manage/{owner.pk}/password/",
                                          {"password": "new-password-123"}).status_code, 404)

    def test_yessin_can_delete_user_and_their_private_data(self):
        from .models import AccountMeasurement
        owner = User.objects.create_user(username="yessin", password="owner-password-123")
        Day.objects.create(user=self.bob, date=timezone.localdate(), plan="legs")
        AccountMeasurement.objects.create(user=self.bob, date=timezone.localdate(), kg=70)
        self.client.force_login(owner)
        url = f"/manage/{self.bob.pk}/delete/"
        self.assertContains(self.client.post(url, {"confirmation": "wrong"}), "exactement")
        self.assertTrue(User.objects.filter(pk=self.bob.pk).exists())
        self.assertRedirects(self.client.post(url, {"confirmation": "bob"}), "/manage/")
        self.assertFalse(User.objects.filter(pk=self.bob.pk).exists())
        self.assertFalse(Day.objects.filter(user=self.bob).exists())
        self.assertFalse(AccountMeasurement.objects.filter(user=self.bob).exists())
        self.assertEqual(self.client.post(f"/manage/{owner.pk}/delete/",
                                          {"confirmation": "yessin"}).status_code, 404)
