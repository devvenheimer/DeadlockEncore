"""Check the released dances and new submissions."""
import io
import json
import re
import wave
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
RIG = json.loads((ROOT / "src/rig.json").read_text())
LIMITS = {"emote.json": 4096, "dance.npz": 10_000_000,
          "music.wav": 11_000_000, "icon.png": 4_000_000}
HUD = (ROOT / "src/encore.js").read_text(encoding="utf-8")
SHIPPED = json.loads(re.search(r"const names = (\[.*?\]);", HUD)[1])
ONCE = {int(i) for i in json.loads(re.search(r"const playOnceMs = (\{.*?\});", HUD)[1])}


def slug(name):
    return re.sub(r"[-_ ]+", "-", name.lower().replace("'", ""))


def require(ok, message):
    if not ok:
        raise ValueError(message)


def dance_seconds(path, existing):
    # Bound expanded sizes and check the NPY headers before allocating arrays.
    arrays = {}
    with zipfile.ZipFile(path) as archive:
        members = archive.infolist()
        require(len(members) == 3 and {m.filename for m in members} ==
                {"fps.npy", "points.npy", "deltas.npy"}, "Expected fps, points and deltas")
        require(sum(m.file_size for m in members) <= 10_000_000, "Expanded NPZ exceeds 10 MB")
        for item in members:
            raw = io.BytesIO(archive.read(item))
            fmt = np.lib.format
            version = fmt.read_magic(raw)
            require(version in [(1, 0), (2, 0)], "Export with numpy.savez")
            reader = fmt.read_array_header_1_0 if version == (1, 0) else fmt.read_array_header_2_0
            shape, _, dtype = reader(raw)
            key = item.filename[:-4]
            if key == "fps":
                require(shape == () and dtype.kind in "iu", "fps must be a scalar integer")
            else:
                tail = (3,) if key == "points" else (3, 3)
                require(len(shape) >= 2 and shape[0] == len(RIG) and (2 if existing else 31) <= shape[1] <= 1801
                        and shape[2:] == tail and dtype.kind == "f" and dtype.itemsize in (4, 8),
                        f"Unexpected shape or type for {key}")
            require(raw.tell() + int(np.prod(shape)) * dtype.itemsize == item.file_size,
                    "Unexpected array size")
            raw.seek(0)
            arrays[key] = np.load(raw, allow_pickle=False)
    p, r = arrays["points"], arrays["deltas"]
    require(arrays["fps"].item() in ((30, 120) if existing else (30,)) and p.shape[:2] == r.shape[:2], "Use matching frames at 30 fps")
    require(np.max(np.abs(p)) <= 10 and np.max(np.abs(r)) <= 1.002, "Invalid dance coordinates")
    require(np.allclose(r.swapaxes(-1, -2) @ r, np.eye(3), atol=.002)
            and np.allclose(np.linalg.det(r), 1, atol=.002), "Invalid rotation matrices")
    if not existing:
        require(np.allclose(p[:, 0], p[:, -1], atol=.002) and np.allclose(r[:, 0], r[:, -1], atol=.005),
                "Repeat the starting pose at the end of the loop")
    return (p.shape[1] - 1) / arrays["fps"].item()


def validate(folder, existing=False):
    require(folder.is_dir() and not folder.is_symlink() and
            re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", folder.name), "Use a lowercase folder name")
    files = list(folder.iterdir())
    missing = LIMITS.keys() - {p.name for p in files}
    require(not missing, f"{folder.name} needs {', '.join(sorted(missing))}")
    for f in files:
        require(f.name in LIMITS and not f.is_symlink() and f.is_file()
                and 0 < f.stat().st_size <= LIMITS[f.name], f"Unexpected or oversized file {f}")
    meta = json.loads((folder / "emote.json").read_text(encoding="utf-8"))
    require(isinstance(meta, dict), "Expected an object in emote.json")
    name = meta.get("name")
    require(isinstance(name, str) and slug(name) == folder.name, "Title must match the folder")
    if existing:
        require(name in SHIPPED and meta.get("playOnce") is (SHIPPED.index(name) in ONCE),
                "Check the shipped title and playback mode")
        repeats = [meta.get(k) for k in ("danceRepeats", "musicRepeats")]
        require(all(type(n) is int and 1 <= n <= 32 for n in repeats), "Invalid repeat counts")
    else:
        require(set(meta) == {"name", "author", "license", "source"}
                and all(isinstance(s, str) and s.strip() and s.isprintable() for s in meta.values()),
                "Include name, author, license and source")
        require(re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9 _-]{0,23}", name) and not name.endswith(" ")
                and not re.fullmatch(r"(?i)con|prn|aux|nul|com\d|lpt\d", name)
                and folder.name not in {slug(n) for n in SHIPPED}, "Invalid or reserved title")
        repeats = [1, 1]

    seconds = dance_seconds(folder / "dance.npz", existing)
    with wave.open(str(folder / "music.wav"), "rb") as audio:
        n = audio.getnframes()
        require(audio.getparams()[:3] == (2, 2, 44100) and 44100 <= n <= 44100 * 61
                and len(audio.readframes(n)) == n * 4, "Supply stereo 44100 Hz 16-bit PCM audio")
        # The two one-shots have silent recovery frames after the song.
        if not meta.get("playOnce"):
            ratio = n / 44100 * repeats[1] / (seconds * repeats[0])
            require(abs(ratio - 1) <= .05, "Music must be within 5% of the dance duration")

    with Image.open(folder / "icon.png", formats=["PNG"]) as image:
        require(max(image.size) <= 2048 and "A" in image.getbands() and not image.is_animated,
                "Use a static transparent PNG up to 2048 px")
        mask = np.array(image.getchannel("A")) >= 128
        require(mask.any() and not mask.all() and np.count_nonzero(np.diff(
            np.pad(mask, ((0, 0), (1, 1))), axis=1)) <= 60000, "Invalid or overly detailed silhouette")
    return name


def main():
    base = ROOT / "emotes"
    shipped = {slug(name) for name in SHIPPED}
    folders = {f.name: f for f in base.iterdir() if f.name != "README.md"}
    require(len(shipped) == len(SHIPPED), "Duplicate wheel title")
    require(shipped <= folders.keys(), f"Missing folders: {sorted(shipped - folders.keys())}")
    for key, folder in sorted(folders.items()):
        try:
            print("OK", validate(folder, key in shipped))
        except Exception as error:
            raise SystemExit(f"{folder.name}: {error}") from error
    print(f"Checked {len(shipped)} released dances and {len(folders) - len(shipped)} submissions.")


if __name__ == "__main__":
    main()
