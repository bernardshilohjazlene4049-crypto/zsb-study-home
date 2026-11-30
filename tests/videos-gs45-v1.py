"""Local integration check for the gs45 video manifest and generated page."""
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def main():
    if len(sys.argv) != 2:
        raise SystemExit("usage: python3 tests/videos-gs45-v1.py <math-ch45-videos directory>")
    batch = Path(sys.argv[1]).resolve()
    manifest = batch / "manifest.json"
    release = batch / "release.json"
    if not manifest.is_file() or not release.is_file():
        raise SystemExit(f"manifest.json and release.json are required in {batch}")
    subprocess.run(
        [
            sys.executable,
            str(ROOT / "tools/integrate-gs45-videos.py"),
            str(manifest),
            str(release),
            "--check",
        ],
        cwd=ROOT,
        check=True,
    )


if __name__ == "__main__":
    main()
