# SL-1 Reactor 1961 - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed by `mix.py`.
Voice = `voice/voice.wav`, gain only (no EQ, no compression, no pitch).

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 2,704,450 samples = 56.343 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain (they sum to the mix before the master limiter) |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.2 dBTP**, LRA 2.4 LU, max momentary -8.6 LUFS, max short-term -12.1 LUFS
- Stems: voice -13.8 LUFS, music -24.3 LUFS, sfx -33.1 LUFS (voice gain +6.80 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.2 dBTP): max gain reduction 6.58 dB, active (>0.1 dB) on 17.70 % of samples, >0.5 dB on 8.11 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.2 LUFS
  Loudness range:
    LRA:         2.4 LU
    Threshold: -34.2 LUFS
    LRA low:   -15.5 LUFS
    LRA high:  -13.0 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 = median and 10th percentile of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section (shots) | time s | voice | music | sfx | bed | margin LU | speech median LU | speech p10 LU |
|---|---|---|---|---|---|---|---|---|
| hook | 0.00-3.31 | -11.7 | -21.6 | -36.4 | -21.4 | 9.7 | 8.7 | 2.8 |
| setting | 3.31-13.02 | -13.8 | -24.3 | -30.0 | -23.4 | 9.6 | 9.2 | 4.0 |
| action | 13.02-31.25 | -13.7 | -23.7 | -38.8 | -23.6 | 9.9 | 9.7 | 4.4 |
| burst (dropout) | 31.25-32.28 | -18.5 | -47.0 | -24.1 | -24.1 | 5.6 | 5.3 | 4.0 |
| return | 32.28-38.26 | -14.3 | -26.3 | -36.3 | -25.9 | 11.6 | 12.0 | 6.0 |
| bowl | 38.26-45.49 | -13.3 | -24.8 | -29.3 | -24.7 | 11.4 | 11.2 | 5.5 |
| consequence | 45.49-49.74 | -13.9 | -24.4 | -38.7 | -24.2 | 10.4 | 10.1 | 2.7 |
| callback | 49.74-56.34 | -15.6 | -26.9 | -38.6 | -26.6 | 11.0 | 10.3 | 5.3 |

## Music map (original march, Bb major, 120 bpm: quarter note = footfall)
Music target per section, LU under the voice (after a -3 dB speech duck keyed from words.json): hook -9.5, setting -10.5, action -10.0, return -12.0, bowl -11.5, consequence -10.5, callback -11.0. Applied section gains (dB): hook -11.0, setting -10.7, action -8.2, return -10.6, bowl -9.3, consequence -9.7, callback -12.9, dropout -8.2.

Rides (music only, dB): 2.60-3.30 s -3.0, 31.60-32.25 s -4.0, 52.40-53.10 s -3.0 - so quiet sentence-final words stay on top and the band blooms in the gaps after them.

| time s | frame | music |
|---|---|---|
| 0.00 | 0 | hook: theme A1-A2 tutti, 7 whistlers, tuba/after-beats/snare; snare fill under 'blew the lid off a reactor.' |
| 3.40 | 102 | setting: theme A1-A2 light (glock + fife, tuba on 1/3, horns on 2/4, light snare) |
| 7.40 | 222 | full band: theme A3-A4 (cymbal) under the Arctic radar purpose |
| 15.60 | 468 | action: light theme repeats, operators reconnect rods, central rod lifts |
| 24.00 | 720 | action: soft oompah as central rod rises, snare roll crescendo into the dead stop |
| 31.25 | 938 | DEAD STOP on the steam snap - music silent until Luckily |
| 32.35 | 970 | warm return: pad Bb - Eb/Bb - Bb - F7, soft low brass, vibes on Luckily/Unluckily (memorial) |
| 38.35 | 1150 | cooker: music-box theme A1 over the pressure-cooker analogy |
| 45.55 | 1366 | consequence: march returns soft, hard rule, 6 whistlers, theme A1-A2 |
| 49.85 | 1496 | callback: relaxed swung version over buried mound and plaque, vibes, walking pizzicato bass, brushes |
| 55.55 | 1666 | final Bb chord on the memorial plaque, rings out, faded to silence |

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule) + distance/intensity offsets. BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -13.8 LUFS integrated).

| # | time s | frame | cue | what | naive LU | applied LU | mix LUFS | pan |
|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.0 | amb_farm (bed, integrated) | Idaho desert air: breeze, distant birds (hook-setting) | -29 | -29.0 | -42.8 | +0.00 |
| 2 | 2.250 | 67.5 | release_clank | hook lid blow steam boom | -10 | -16.0 | -29.8 | +0.00 |
| 3 | 3.315 | 99.5 | family_murmur | operators murmur, desert site | -10 | -16.0 | -29.9 | +0.00 |
| 4 | 8.650 | 259.5 | fall_whistle | Arctic wind whoosh | -6 | -12.0 | -25.8 | +0.00 |
| 5 | 25.600 | 768.0 | warning_clank | control rod lift: metal clank + rattle | -7 | -13.0 | -26.8 | +0.00 |
| 6 | 27.600 | 828.0 | hands_strain | central rod strain whoosh | -10 | -16.0 | -29.8 | +0.00 |
| 7 | 31.250 | 937.5 | amb_blast (bed, integrated) | steam rumble bed (snap to Luckily) | -18 | -18.0 | -31.8 | +0.00 |
| 8 | 31.250 | 937.5 | exploded_hit | steam flash eruption, lid clank | -6 | -12.0 | -25.8 | +0.00 |
| 9 | 31.250 | 937.5 | impact_boom | steam snap boom, then quiet | -12 | -18.0 | -31.8 | +0.00 |
| 10 | 31.700 | 951.0 | house_wreck | steam jet whoosh | -5 | -11.0 | -24.8 | +0.00 |
| 11 | 32.283 | 968.5 | amb_farm2 (bed, integrated) | quiet air returns (memorial-analogy-callback) | -30 | -30.0 | -43.8 | +0.00 |
| 12 | 35.200 | 1056.0 | chickens_gone | hushed memorial murmur | -13 | -19.0 | -33.1 | +0.00 |
| 13 | 38.259 | 1147.8 | cat_bell | pressure cooker clink | -16 | -22.0 | -35.8 | +0.20 |
| 14 | 40.600 | 1218.0 | empty_swell | cooker steam swell | -10 | -16.0 | -29.8 | +0.00 |
| 15 | 42.371 | 1271.1 | squeeze_creak | cooker plug creak | -9 | -15.0 | -28.8 | +0.00 |
| 16 | 42.820 | 1284.6 | doors_smash | cooker plug steam release | -5 | -11.0 | -24.8 | +0.00 |
| 17 | 43.900 | 1317.0 | empty_pop | cooker lid soft pop | -5 | -11.0 | -24.8 | +0.00 |
| 18 | 46.800 | 1404.0 | survived_clank | rod lock collar clanks | -11 | -17.0 | -30.8 | +0.00 |
| 19 | 53.113 | 1593.4 | crater_steps | footsteps by memorial wreath | -16 | -22.0 | -35.8 | +0.00 |
| 20 | 53.913 | 1617.4 | theatre_step | quiet footstep 2/3 by the plaque | -16 | -22.0 | -35.8 | +0.20 |
| 21 | 54.713 | 1641.4 | theatre_step | quiet footstep 3/3 by the plaque | -16 | -22.0 | -35.8 | +0.00 |
| 22 | 55.443 | 1663.3 | final_chime | soft triangle chime on the final chord | -12 | -18.0 | -31.8 | +0.30 |
