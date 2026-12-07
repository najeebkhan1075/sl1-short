# SL-1 Reactor Explosion 1961 — build notes
Queue-3 #8, build-ahead. Platform assigned later (next free).
Platform-agnostic: GitHub workflow prepared locally at
~/workspace/sl1-workflow-render.yml (20 chunks 0-1689,
env-mode CHUNK_START/CHUNK_END/SCALE, jpeg frames %05d.jpeg,
stitch image2 -framerate 30 before -i, explicit maps, no -shortest)
+ modal/ folder (app sl1-short, volume sl1-frames, 1690 frames,
34x50 chunks). Repo has NO .github/workflows (workflow added by
parent at launch). Env-mode render-frames.mjs: jpeg .jpeg names.
- Facts in SCRIPT.md (Wikipedia SL-1; OSTI/AEC; Stanford): 3 Jan 1961
  9:01pm, Idaho desert, Army ~3MW reactor for Arctic radar power/heat,
  central rod lifted ~20in instead of ~4in, prompt critical, steam
  explosion (not nuclear detonation), 3 operators died, only US reactor
  accident with immediate deaths, buried near site, plaque 2022,
  lesson: no single rod may take a core critical.
- MEMORIAL: no death jokes, no bodies, no people in hook/cutaway/
  steam-snap/empty-desert shots, music dropout snap->Luckily
  (31.25-32.283), plaque + wreath golden ending.
- Script 196 words 16 sentences, voice avocado_v2:vdc_3756
  speed135, 56.343s, 1690 frames, words scale 0.9599.
  Mix -14.0 LUFS, true peak -1.2 dBTP, music +3 / SFX -6.
- Shots: 0-99 hook lid/steam golden, 99-260 Idaho desert building,
  260-391 Arctic radar inset, 391-523 three operators return,
  523-742 control-rod cutaway brakes, 742-864 lift 4 vs 20 inches,
  864-968 steam snap exterior no people, 968-1148 empty desert
  luckily/unluckily golden, 1148-1365 pressure cooker,
  1365-1492 hard rule rod locks, 1492-1690 buried mound + plaque golden.
- World: cylindrical steel reactor building + annex in sagebrush
  desert with mountains/power poles/fence, Arctic snow radar tower
  rotating dish + huts + fuel drums, cutaway vessel water/core/rods
  with green 4in + red 20in markers, steam/dust pools, pressure
  cooker plug/lid pop, burial mound + bronze plaque + wreath.
- tsc clean. On finish verify exactly 1690 frames, 1440x2560,
  30fps, ending, blackdetect; numbered delivery + Drive
  "3D 2k shorts" + title/hashtags (parent assigns number/platform).
