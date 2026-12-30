"""Records what clips.mjs lists from the language.json of each language, on the author's computer. The games only play the finished files.

    pip install torch numpy safetensors huggingface_hub faster-whisper        # and ffmpeg
    hf download lion-ai/wilga-1.5 --local-dir wilga-1.5
    python languages/tools/speak.py --model wilga-1.5 [--language pl]

Only clips that are missing or have changed are recorded. Words and numbers are checked with speech recognition, which gets up to
four readings of each. The doubtful ones are listed at the end: listen to them, and to all letters and syllables.
"""
import argparse, json, re, subprocess, sys
from pathlib import Path

import numpy as np

LANGUAGES = Path(__file__).resolve().parents[1]
VOICES = {file.parent.name: json.loads(file.read_text())["voice"] for file in sorted(LANGUAGES.glob("*/language.json"))}
SPEED = 0.85
READINGS = 4
CHECKED = ("word", "number")
RATE = 24000

parser = argparse.ArgumentParser()
parser.add_argument("--model", required=True, help="the folder with Wilga 1.5")
parser.add_argument("--language", choices=VOICES)
options = parser.parse_args()
sys.path.insert(0, options.model)
from wilga15 import Wilga
from wilga15.frontend import BOS, EOS, Phonemes
from faster_whisper import WhisperModel

plain = lambda text: re.sub(r"[^\w]", "", text.lower())


def ffmpeg(args, audio):
    return subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", *args], input=audio.astype("<f4").tobytes(), capture_output=True, check=True).stdout


def read(model, say, **how):
    frontend = model.frontend
    if say.startswith("/"):
        symbols = (BOS, *say.strip("/").split(), ".", EOS)
        sounds = Phonemes(symbols, tuple(frontend.symbol_ids[s] for s in symbols), tuple(int(s in frontend.vowels) for s in symbols))
        frontend.phonemize = lambda text: sounds
    try:
        return trim(model.speak("a" if say.startswith("/") else say, speed=SPEED, **how))
    finally:
        vars(frontend).pop("phonemize", None)


def trim(audio):
    """Cuts the silence around the voice and makes all clips equally loud."""
    level = np.convolve(np.abs(audio), np.ones(240) / 240, "same")
    # F and H are a hundred times quieter than a vowel.
    heard = np.where(level > 0.003 * np.abs(audio).max())[0]
    cut = audio[max(0, heard[0] - RATE // 50):heard[-1] + RATE // 25].copy()
    fade = np.linspace(0, 1, RATE // 100)
    cut[:len(fade)] *= fade
    cut[-len(fade):] *= fade[::-1]
    loud = np.sqrt(np.mean(cut[np.abs(cut) > 0.05 * np.abs(cut).max()] ** 2))
    return cut * min(0.16 / loud, 0.95 / np.abs(cut).max())


clips = json.loads(subprocess.run(["node", "--experimental-strip-types", "--no-warnings", LANGUAGES / "tools/clips.mjs", "--json"], capture_output=True, check=True, text=True).stdout)
ears, doubtful = None, []
for language in [options.language] if options.language else VOICES:
    file = LANGUAGES / language / "voice/made.json"
    old = json.loads(file.read_text()) if file.exists() else {}
    new, voice = {}, None
    for clip in (c for c in clips if c["language"] == language):
        entry, target = {"say": clip["say"], "voice": VOICES[language], "speed": SPEED}, LANGUAGES / f"{clip['file']}.mp3"
        before = old.get(clip["id"], {})
        if target.exists() and all(before.get(k) == v for k, v in entry.items()):
            new[clip["id"]] = before
            continue
        voice = voice or Wilga(language)
        for seed in range(READINGS if clip["kind"] in CHECKED else 1):
            audio = read(voice, clip["say"], voice=entry["voice"], seed=seed)
            if clip["kind"] not in CHECKED:
                break
            ears = ears or WhisperModel("small", device="cpu", compute_type="int8")
            sound = np.frombuffer(ffmpeg(["-ar", "16000", "-f", "f32le", "-"], np.pad(audio, RATE // 2)), "<f4")
            heard = "".join(part.text for part in ears.transcribe(sound, language=language, beam_size=3, without_timestamps=True)[0]).strip()
            if seed == 0:
                first = audio, heard
            if plain(heard) in (plain(clip["text"]), clip.get("digits")):
                break
        else:
            audio, heard = first
            entry["heard"] = heard
            doubtful.append(f"{clip['id']}: {heard}")
        target.parent.mkdir(parents=True, exist_ok=True)
        ffmpeg(["-b:a", "48k", target], audio)
        new[clip["id"]] = entry
    needed = {LANGUAGES / f"{clip['file']}.mp3" for clip in clips}
    for gone in set((LANGUAGES / language / "voice").rglob("*.mp3")) - needed:
        gone.unlink()
    file.write_text(json.dumps(new, ensure_ascii=False, indent=1) + "\n")
    print(language, len(new), "clips")
print("Listen to these first:", *doubtful, sep="\n  ")
