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
    "full": ("Corps entier", "Full", "#e88ebc", ["leg", "chest", "back", "hammer_abdominal_oblique_crunch"]),
    "push": ("Pecs & épaules", "Pecs", "#ffda24", ["chest", "shoulder", "pec", "rope_pushdown"]),
    "chest": ("Pecs & triceps", "Pecs & triceps", "#ff8669", ["chest", "pec", "rope_pushdown"]),
    "shoulders": ("Épaules & abdos", "Épaules", "#63ceef", ["shoulder", "hammer_lateral_raise", "hammer_abdominal_oblique_crunch"]),
    "pull": ("Dos & biceps", "Dos", "#79baff", ["back", "low_row", "pure_biceps"]),
    "legs": ("Jambes", "Jambes", "#bd9bff", ["leg", "prone_leg_curl", "leg_extension", "abductor"]),
    "core": ("Abdominaux", "Abdos", "#ffa06c", ["hammer_abdominal_oblique_crunch", "rotary_torso"]),
    "cardio": ("Cardio", "Cardio", "#62debb", ["runner"]),
    "rest": ("Repos", "Repos", "#84878e", []),
}
WEEK = ["push", "pull", "rest", "legs", "rest", "cardio", "rest"]

MACHINES = {
    key: (name, muscle, "Excite" if key == "runner" else "Selection 900")
    for key, (name, muscle) in MACHINES.items()
}
with Path(__file__).with_name("equipment.json").open(encoding="utf-8") as file:
    for key, (name, muscle, series, source) in json.load(file).items():
        MACHINES[key] = (name, muscle, series)

MACHINES.update(GYM_EXERCISES)
MUSCLES = sorted({machine[1] for machine in MACHINES.values()})
