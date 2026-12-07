# SL-1 Reactor 1961 — Modal render plan (build-ahead, platform later)

Adapted from london-beer-flood-short/modal. Account najeebkhan1075,
Modal Starter, $30/month free credit, budget cap locked $30.
NEVER pay anything; stay inside free credit (modelled ~$1.3/video).

- App `sl1-short`, volume `sl1-frames`,
  repo https://github.com/najeebkhan1075/sl1-short (public),
  comp SL1Short, TOTAL_FRAMES 1690, cpu=8 / memory=16384.
- Per-frame JPEG save via remotion/scripts/render-frames.mjs
  (env-mode capable, element-<N>.jpeg), 50-frame chunks, verified
  skip — never re-render a finished frame.
- Stitch: image2 demuxer, `-framerate 30` BEFORE `-i`, mux
  audio/mix.wav WITHOUT `-shortest`, verify 1440x2560 / 30 fps /
  1690 frames / 56.343 s, run short_qa.py.

```bash
modal deploy modal/modal_app.py
modal run modal/modal_app.py::render_range --a 0 --b 49    # test FIRST
modal run modal/modal_app.py::stitch_and_mux
modal volume get sl1-frames sl1-final.mp4 .
```
Do NOT log anything out. Do not start until parent assigns platform.
