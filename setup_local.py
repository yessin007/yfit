"""Generate private values used by local Compose, once."""
import os
import secrets
from pathlib import Path

path = Path(__file__).with_name(".env")
if not path.exists():
    with os.fdopen(os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w") as env:
        for key in ["DB_PASSWORD", "DJANGO_SECRET_KEY"]:
            print(f"{key}={secrets.token_hex(32)}", file=env)
