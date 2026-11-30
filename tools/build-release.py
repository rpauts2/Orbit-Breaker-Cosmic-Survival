#!/usr/bin/env python3
"""Build a minimal, deterministic CrazyGames HTML5 upload archive."""
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
ARCHIVE = DIST / "orbit-breaker-crazygames.zip"
RUNTIME_FILES = (
    "index.html",
    "game.js",
    "styles.css",
    "leaderboard-config.js",
    "assets/orbit-breaker-icon.svg",
)
REQUIRED_HTML_REFERENCES = (
    'href="styles.css"',
    'src="leaderboard-config.js"',
    'src="game.js"',
    'href="assets/orbit-breaker-icon.svg"',
)


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def main() -> None:
    for relative in RUNTIME_FILES:
        path = ROOT / relative
        if not path.is_file():
            raise SystemExit(f"Missing required runtime file: {relative}")

    html = (ROOT / "index.html").read_text(encoding="utf-8")
    missing = [reference for reference in REQUIRED_HTML_REFERENCES if reference not in html]
    if missing:
        raise SystemExit("index.html is missing runtime references: " + ", ".join(missing))

    DIST.mkdir(exist_ok=True)
    file_manifest = []
    with ZipFile(ARCHIVE, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for relative in RUNTIME_FILES:
            data = (ROOT / relative).read_bytes()
            info = ZipInfo(relative, date_time=(1980, 1, 1, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
            file_manifest.append({
                "path": relative,
                "bytes": len(data),
                "sha256": sha256(data),
            })

    with ZipFile(ARCHIVE, "r") as archive:
        names = archive.namelist()
        if names != list(RUNTIME_FILES):
            raise SystemExit(f"Unexpected archive contents: {names}")
        corrupt = archive.testzip()
        if corrupt:
            raise SystemExit(f"ZIP CRC check failed for: {corrupt}")

    archive_bytes = ARCHIVE.read_bytes()
    manifest = {
        "commit": os.environ.get("GITHUB_SHA", "local"),
        "archive": ARCHIVE.name,
        "archive_bytes": len(archive_bytes),
        "uncompressed_runtime_bytes": sum(item["bytes"] for item in file_manifest),
        "archive_sha256": sha256(archive_bytes),
        "files": file_manifest,
        "excluded": ["tests/", "tools/", "documentation", "assets/covers/"],
    }
    (DIST / "release-manifest.json").write_text(
        json.dumps(manifest, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Built {ARCHIVE.relative_to(ROOT)}")
    print(f"Compressed archive: {manifest['archive_bytes']:,} bytes")
    print(f"Uncompressed runtime: {manifest['uncompressed_runtime_bytes']:,} bytes")
    print(f"SHA-256: {manifest['archive_sha256']}")
    print("Included files: " + ", ".join(RUNTIME_FILES))


if __name__ == "__main__":
    main()
