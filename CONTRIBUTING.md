# Add a dance

Just have an idea? [Suggest a dance or feature](https://github.com/devvenheimer/DeadlockEncore/issues/new?template=suggestion.yml) without uploading files.

Fork [Deadlock Encore](https://github.com/devvenheimer/DeadlockEncore) and create one folder under `emotes/`. Use the dance title in lowercase with hyphens between words, like `side-step`.

Include **all four files**.

| File | Requirements |
| --- | --- |
| `dance.npz` | One complete dance at 30 fps. Repeat the first pose at the end. |
| `music.wav` | Stereo, 44.1 kHz, 16-bit PCM. Trim it to the dance length, within 5%. |
| `icon.png` | Static transparent PNG with a clear silhouette, up to 2048 × 2048. |
| `emote.json` | Title, credits, source and license for everything you include. |

Use this format for `emote.json`. Replace the example credits with your own.

```json
{
  "name": "Side Step",
  "author": "Your public name",
  "source": "Who made the dance, music and icon, with links where applicable",
  "license": "Permission or license for each file"
}
```

Pick a unique title of up to 24 characters. Start with a letter or number and use English letters, numbers, spaces, underscores or hyphens. Only submit files you can share and allow others to adapt.

## Create the dance file

Run these commands from the repo root with Python 3.11 or newer.

```sh
python -m pip install -r tools/requirements.txt
python tools/example.py
```

The [example](tools/example.py) generates a two-second wave in `sample-wave/`. Adapt it or export your own dance using the 52 joints in [rig.json](src/rig.json), in file order. Each joint lists its parent and its start and end positions at rest.

Save numeric arrays with `numpy.savez_compressed("dance.npz", fps=30, points=points, deltas=deltas)`.

| Array | Format |
| --- | --- |
| `fps` | Integer 30 |
| `points` | (52, frames, 3) joint positions in metres. +X is the dancer's left, −Y is forward and +Z is up. |
| `deltas` | (52, frames, 3, 3) world rotations relative to rest, applied to column vectors. |

Use float32 or float64 and 31–1801 frames including the repeated endpoint. Keep the NPZ under 10 MB expanded, the WAV under 11 MB and the icon under 4 MB.

## Submit

Put your folder in `emotes/` and open a pull request against `main` with just that folder. GitHub checks the file formats automatically. To catch errors before you submit, run `python tools/validate.py`.

Before merging, a maintainer tests the dance in Deadlock and records the result on the pull request. You can submit the files without building a VPK yourself.
