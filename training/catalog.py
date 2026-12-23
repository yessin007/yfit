import json
from pathlib import Path

from .gym import GYM_EXERCISES

# Identifiants stables, également utilisés pour les photos et le journal.
MACHINES = {
    "chest": ("Chest Press", "Pectoraux"),
    "pec": ("Pectoral", "Pectoraux"),
    "shoulder": ("Shoulder Press", "Épaules"),
    "delts_machine": ("Delts Machine", "Épaules"),
    "reverse_fly": ("Reverse Fly", "Épaules"),
    "arm_extension": ("Arm Extension", "Triceps"),
    "biceps": ("Arm Curl", "Biceps"),
    "back": ("Vertical Traction", "Dos"),
    "low_row": ("Low Row", "Dos"),
    "upper_back": ("Upper Back", "Dos"),
    "lower_back": ("Lower Back", "Dos"),
    "pulley": ("Pulley", "Dos"),
    "pulldown": ("Pulldown", "Dos"),
    "lat_machine": ("Lat Machine", "Dos"),
    "leg": ("Leg Press", "Jambes"),
    "leg_extension": ("Leg Extension", "Quadriceps"),
    "curl": ("Leg Curl", "Ischios"),
    "prone_leg_curl": ("Prone Leg Curl", "Ischios"),
    "adductor": ("Adductor", "Adducteurs"),
    "abductor": ("Abductor", "Fessiers"),
    "multihip": ("Multi Hip", "Fessiers"),
    "total_abdominal": ("Total Abdominal", "Abdos"),
    "rotary_torso": ("Rotary Torso", "Obliques"),
    "abdominal_crunch": ("Abdominal Crunch", "Abdos"),
    "runner": ("Tapis de course", "Cardio"),
}
PLANS = {
    "full": ("Corps entier", "Full", "#e88ebc", ["leg", "chest", "back", "shoulder", "hammer_abdominal_oblique_crunch"]),
    "push": ("Pecs & épaules", "Pecs", "#ffda24", ["chest", "pec", "hs_il_horizontal_bench_press", "shoulder", "hammer_lateral_raise"]),
    "chest": ("Pecs & triceps", "Pecs & triceps", "#ff8669", ["chest", "pec", "hs_il_horizontal_bench_press", "rope_pushdown", "parallel_dips"]),
    "shoulders": ("Épaules & abdos", "Épaules", "#63ceef", ["shoulder", "hammer_lateral_raise", "reverse_fly", "hammer_abdominal_oblique_crunch", "rotary_torso"]),
    "pull": ("Dos & biceps", "Dos", "#79baff", ["back", "low_row", "pure_row", "pure_biceps", "dumbbell_curl"]),
    "legs": ("Jambes", "Jambes", "#bd9bff", ["leg", "leg_extension", "hammer_v_squat", "pure_rear_kick", "abductor"]),
    "core": ("Pecs & abdos", "Pecs & abdos", "#ffa06c", ["chest", "pec", "pure_chest_press", "hammer_abdominal_oblique_crunch", "rotary_torso"]),
    "cardio": ("Cardio & abdos", "Cardio", "#62debb", ["runner", "skill_skillrow", "excite_climb_live", "hammer_abdominal_oblique_crunch", "rotary_torso"]),
    "run": ("Course sur Strava", "Course", "#62debb", []),
    "stretch": ("Stretching", "Récupération", "#b3a5f5", []),
    "rest": ("Repos", "Repos", "#84878e", []),
}
WEEK = ["push", "pull", "legs", "shoulders", "rest", "run", "rest"]

MACHINES = {
    key: (name, muscle, "Excite" if key == "runner" else "Selection 900")
    for key, (name, muscle) in MACHINES.items()
}
with Path(__file__).with_name("equipment.json").open(encoding="utf-8") as file:
    for key, (name, muscle, series, source) in json.load(file).items():
        MACHINES[key] = (name, muscle, series)

MACHINES.update(GYM_EXERCISES)
MUSCLES = sorted({machine[1] for machine in MACHINES.values()})
