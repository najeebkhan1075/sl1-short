# SL-1 picture/sound timeline. DUR is the measured
# voice.wav duration; every beat is anchored to words.json (sentence-by-sentence
# estimated timings) and sentences.json (exact sentence starts).
import json
import os
import wave

FPS = 30
_HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(_HERE)
VOICE = os.path.join(ROOT, "voice", "voice.wav")


def _voice_dur():
    with wave.open(VOICE, "rb") as w:
        return w.getnframes() / w.getframerate()


DUR = _voice_dur()                       # 67.599 s (measured)
TOTAL = int(round(DUR * FPS))
fr = lambda f: f / FPS

WORDS = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))


def word_start(word, occurrence=0):
    """start time of the n-th occurrence of a word in words.json"""
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["start"])


def word_end(word, occurrence=0):
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["end"])


# sentence starts (exact, from sentences.json) -- the reliable anchors
SENT = {0: 0.0, 1: 3.315, 2: 8.65, 3: 13.017, 4: 17.442, 5: 20.7, 6: 24.726, 7: 26.648, 8: 28.797, 9: 32.283, 10: 35.2, 11: 38.259, 12: 42.371, 13: 45.487, 14: 49.741, 15: 53.113}

# ---- anchors from the narration (words.json / sentences.json) ----
# Legacy names kept so music.py / sfx.py / mix.py need no structural changes.
HOOK_END = SENT[1]                       
SETTING_END = SENT[3]                    # 14.004 dangerous secret
HOOP = SENT[3]
SLIP = 25.6                           # nobody tested
BURST_SENT = SENT[8]                     # roll sentence (dropout)
BURST = 2.25                             # final list begins
NOWARN = SENT[5]
BLAST = 31.25                             # capsize completes
WALL = 31.7
GALLONS = 42.82
WAVE = SENT[2]
TEA = SENT[11]
WAKE = SENT[10]
SNAP = 31.25
DIED2 = SENT[10]
LUCKILY = SENT[9]
UNLUCKY = SENT[10]
VAT = SENT[12]
HOOPS = SENT[9]
STRAIN = 27.6
BALLOON = 40.6
POP = 43.9                              # bookcase tips
AFTER = SENT[13]
CENTURY = SENT[13]
THEATRE = SENT[15]
STILL = SENT[15]
END = DUR

# music dropout: silent from steam snap, returns at Luckily (memorial)
QUAKE = SNAP
DROPOUT_START = QUAKE
RETURN = LUCKILY
CRASH = SNAP
BOWL_ANALOGY = SENT[11]
LAKE = SENT[14]

# music sections (name, start, end) — also the mix level-automation sections.
# "action" is the 2 s build into the burst (snare roll into the dead stop);
# the burst itself is the dropout.
SECTIONS = [
    ("hook", 0.0, HOOK_END),
    ("setting", HOOK_END, SETTING_END),
    ("action", SETTING_END, QUAKE),
    ("dropout", QUAKE, RETURN),
    ("return", RETURN, BOWL_ANALOGY),
    ("bowl", BOWL_ANALOGY, AFTER),
    ("consequence", AFTER, LAKE),
    ("callback", LAKE, DUR),
]


def words(path):
    return json.load(open(path, encoding="utf-8"))
