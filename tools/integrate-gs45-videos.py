"""Generate or check the draft videos-gs45-v1 blocks in gs/gs45.html."""
import argparse
from html import escape
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
TAG = "videos-gs45-v1"
REPOSITORY = "bernardshilohjazlene4049-crypto/zsb-study-home"
RELEASE_BASE = f"https://github.com/{REPOSITORY}/releases/download/{TAG}/"
BLOCK = re.compile(r"<!-- videos-gs45-v1:start -->\n.*?<!-- videos-gs45-v1:end -->\n", re.S)
EXPECTED_IDS = [f"gs45.p{number}" for number in range(36, 49)]


def escaped(value):
    return escape(str(value), quote=True)


def validate(manifest, release):
    assert manifest.get("tag") == TAG, manifest.get("tag")
    assert release.get("tag") == TAG, release.get("tag")
    assert type(release.get("draft")) is bool, "release.draft must be a boolean"
    rows = manifest.get("videos")
    assert isinstance(rows, list) and len(rows) == 13, "expected exactly 13 videos"
    assets = release.get("assets")
    assert isinstance(assets, dict), "release.assets must be an object"
    for expected, row in zip(EXPECTED_IDS, rows, strict=True):
        assert row.get("id") == expected, (row.get("id"), expected)
        mp4 = Path(row["mp4"]).name
        vtt = Path(row["vtt"]).name
        assert mp4 == f"{expected}.mp4", mp4
        assert vtt == f"{expected}.vtt", vtt
        assert row.get("release_asset_name") == mp4, row.get("release_asset_name")
        digest = row.get("sha256")
        assert isinstance(digest, str) and re.fullmatch(r"[0-9a-f]{64}", digest), expected
        size = row.get("size_bytes")
        duration = row.get("duration_s")
        assert isinstance(size, int) and not isinstance(size, bool) and size > 0, expected
        assert isinstance(duration, (int, float)) and duration > 0, expected
        mp4_asset = assets.get(mp4)
        vtt_asset = assets.get(vtt)
        assert isinstance(mp4_asset, dict), f"missing release asset {mp4}"
        assert mp4_asset.get("size") == size, (mp4, mp4_asset.get("size"), size)
        assert mp4_asset.get("digest") == f"sha256:{digest}", mp4
        assert isinstance(vtt_asset, dict), f"missing release asset {vtt}"
    return rows


def video_block(row, draft):
    identifier = row["id"]
    number = identifier.removeprefix("gs45.p")
    asset = f"{identifier}.mp4"
    captions = f"{identifier}.vtt"
    minutes, seconds = divmod(round(row["duration_s"]), 60)
    state = "draft" if draft else "published"
    badge = " · 待发布" if draft else ""
    notice = '<p class="v1-notice">视频待发布，发布后可在此播放。</p>\n' if draft else ""
    item = (
        f'<li data-video-id="{escaped(identifier)}" data-asset="{escaped(asset)}" '
        f'data-captions="{escaped(captions)}" data-duration="{escaped(row["duration_s"])}" '
        f'data-bytes="{escaped(row["size_bytes"])}" data-sha256="{escaped(row["sha256"])}">'
        f'<div><span class="v1-title">{escaped(row["point"])} {escaped(row["title"])}</span> '
        f'<span class="v1-time">{minutes}:{seconds:02d}</span></div></li>'
    )
    return (
        '<!-- videos-gs45-v1:start -->\n'
        f'<details class="v1-videos v1-gs45" id="videos-gs45-v1-point-{escaped(number)}" '
        f'data-release="{state}" data-preview="none" data-download-base="{escaped(RELEASE_BASE)}" '
        f'data-pagefind-ignore><summary>新版考点讲解视频（1）{badge}</summary>\n'
        f'{notice}'
        '<ul>\n'
        f'{item}\n'
        '</ul>\n'
        '</details>\n'
        '<!-- videos-gs45-v1:end -->\n'
    )


def head_block():
    return (
        '<!-- videos-gs45-v1:start -->\n'
        '<link rel="stylesheet" href="../assets/css/videos-v1.css">\n'
        '<link rel="stylesheet" href="../assets/css/videos-gs45-v1.css">\n'
        '<script defer src="../assets/js/videos-v1.js"></script>\n'
        '<!-- videos-gs45-v1:end -->\n'
    )


def render(source, rows, draft):
    source = BLOCK.sub("", source)
    lines = source.splitlines(keepends=True)
    head_positions = [index for index, line in enumerate(lines) if line.strip() == "</head>"]
    assert len(head_positions) == 1, "gs/gs45.html must contain one </head>"
    lines.insert(head_positions[0], head_block())
    for row in rows:
        number = row["id"].removeprefix("gs45.p")
        anchor = f'data-kdvideo="kd{number}"'
        positions = [index for index, line in enumerate(lines) if anchor in line]
        assert len(positions) == 1, (anchor, len(positions))
        index = positions[0]
        assert 'class="pvideo kdvideo"' in lines[index], anchor
        assert index + 1 < len(lines) and 'class="core-stack"' in lines[index + 1], (
            anchor, lines[index + 1] if index + 1 < len(lines) else None
        )
        lines.insert(index + 1, video_block(row, draft))
    return "".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("release", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    release = json.loads(args.release.read_text(encoding="utf-8"))
    rows = validate(manifest, release)
    page = ROOT / "gs/gs45.html"
    original = page.read_text(encoding="utf-8")
    generated = render(original, rows, release["draft"]).encode("utf-8")
    if args.check:
        assert page.read_bytes() == generated, page
    elif page.read_bytes() != generated:
        page.write_bytes(generated)
    print(f"{'Checked' if args.check else 'Generated'} {len(rows)} gs45 videos")


if __name__ == "__main__":
    main()
