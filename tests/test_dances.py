import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import json
import tempfile
import unittest
import wave

import numpy as np
from PIL import Image

from validate import validate
from example import generate


class SubmissionTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.folder = self.root / "sample-wave"
        generate(self.folder)

        with wave.open(str(self.folder / "music.wav"), "wb") as w:
            w.setparams((2, 2, 44100, 0, "NONE", ""))
            w.writeframes(bytes(44100 * 4 * 2))
        image = Image.new("RGBA", (16, 16))
        image.putpixel((8, 8), (255, 255, 255, 255))
        image.save(self.folder / "icon.png")

    def test_complete_submission(self):
        self.assertEqual(validate(self.folder), "Sample Wave")

    def test_every_file_required(self):
        for name in ["music.wav", "icon.png", "dance.npz", "emote.json"]:
            with self.subTest(name=name):
                f = self.folder / name
                data = f.read_bytes()
                f.unlink()
                with self.assertRaisesRegex(ValueError, name):
                    validate(self.folder)
                f.write_bytes(data)

    def test_bad_music(self):
        with wave.open(str(self.folder / "music.wav"), "wb") as w:
            w.setparams((2, 2, 44100, 0, "NONE", ""))
            w.writeframes(bytes(44100 * 4))
        with self.assertRaisesRegex(ValueError, "duration"):
            validate(self.folder)

    def test_bad_icon(self):
        Image.new("RGB", (16, 16)).save(self.folder / "icon.png")
        with self.assertRaisesRegex(ValueError, "transparent"):
            validate(self.folder)

    def test_bad_dance(self):
        path = self.folder / "dance.npz"
        with np.load(path, allow_pickle=False) as data:
            p, r = data["points"], data["deltas"]
        for fps in (24, 30):
            np.savez(path, fps=fps, points=p, deltas=r)
            with self.assertRaises(ValueError):
                validate(self.folder)
            p[0, 0, 0] += 1
        np.savez(path, fps=30, points=np.array([None]), deltas=r)
        with self.assertRaises(ValueError):
            validate(self.folder)

    def test_invalid_title(self):
        meta = self.folder / "emote.json"
        meta.write_text(meta.read_text().replace("Sample Wave", "../outside"))
        with self.assertRaises(ValueError):
            validate(self.folder)

    def test_extra_file(self):
        (self.folder / "extra.txt").write_text("unexpected")
        with self.assertRaises(ValueError):
            validate(self.folder)


if __name__ == "__main__":
    unittest.main()
