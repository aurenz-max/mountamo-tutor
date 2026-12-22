# PyInstaller spec, run by desktop/scripts/build.mjs.
from pathlib import Path
from PyInstaller.utils.hooks import collect_all, collect_submodules, copy_metadata

backend = Path(SPECPATH).parents[1] / "backend"
datas = [(str(backend / "assets" / folder), f"assets/{folder}") for folder in ("images", "pictures", "pictures-drawn")]
binaries = []
hidden = collect_submodules("uvicorn") + collect_submodules("websockets") + ["multipart", "email_validator"]
# Packages that load data files, plugins or native libraries at run time.
for package in ("azure.cognitiveservices.speech", "google.genai", "grpc", "firebase_admin", "tzdata", "certifi"):
    d, b, h = collect_all(package)
    datas += d
    binaries += b
    hidden += h
for dist in ("google-cloud-bigquery", "google-cloud-firestore", "google-cloud-core", "google-api-core", "google-genai"):
    datas += copy_metadata(dist)

a = Analysis(
    [str(Path(SPECPATH) / "desktop_server.py")],
    pathex=[str(backend)],
    datas=datas,
    binaries=binaries,
    hiddenimports=hidden + collect_submodules("app.api") + collect_submodules("app.services"),
    excludes=["tkinter", "matplotlib", "IPython", "jupyter", "notebook", "pytest"],
)
exe = EXE(PYZ(a.pure), a.scripts, exclude_binaries=True, name="lumina-backend", console=True, upx=False)
COLLECT(exe, a.binaries, a.datas, name="lumina-backend", upx=False)
