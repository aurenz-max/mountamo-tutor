"""Entry point of the backend inside the Windows app (frozen by PyInstaller, started by desktop/src-tauri).

The working directory is the app's config folder: settings read `.env` from there, and relative credential paths are
resolved against it. Nothing secret is in the bundle.
"""
import argparse
import os
import sys
from pathlib import Path

# The only keys of .env that app code reads from the process environment instead of from settings.
PROCESS_ENV_KEYS = ("LUMINA_LIVE_MODEL", "LUMINA_LIVE_LANGUAGE")
CREDENTIAL_KEYS = ("GOOGLE_APPLICATION_CREDENTIALS", "FIREBASE_ADMIN_CREDENTIALS_PATH")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--config", type=Path, required=True)
    args = parser.parse_args()

    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")

    os.chdir(args.config)
    from dotenv import dotenv_values

    values = dotenv_values(args.config / ".env")
    for key in PROCESS_ENV_KEYS:
        if values.get(key):
            os.environ.setdefault(key, values[key])
    for key in CREDENTIAL_KEYS:
        if values.get(key):
            os.environ[key] = str((args.config / values[key]).resolve())

    import uvicorn
    from app.main import app

    uvicorn.run(app, host="127.0.0.1", port=args.port, log_config=None)


if __name__ == "__main__":
    main()
