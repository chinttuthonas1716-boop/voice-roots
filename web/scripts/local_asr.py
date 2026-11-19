#!/usr/bin/env python3
"""Local Whisper ASR fallback script for Voice Roots web server.
Reads WAV audio directly using the Python standard library without requiring external ffmpeg.
"""
import sys
import json
import wave
import numpy as np

def read_wav_np(path: str) -> np.ndarray:
    with wave.open(path, "rb") as w:
        n_channels = w.getnchannels()
        sampwidth = w.getsampwidth()
        framerate = w.getframerate()
        data = w.readframes(w.getnframes())

        if sampwidth == 2:
            arr = np.frombuffer(data, dtype=np.int16).astype(np.float32) / 32768.0
        elif sampwidth == 4:
            arr = np.frombuffer(data, dtype=np.int32).astype(np.float32) / 2147483648.0
        else:
            arr = np.frombuffer(data, dtype=np.uint8).astype(np.float32) / 128.0 - 1.0

        if n_channels > 1:
            arr = arr.reshape(-1, n_channels).mean(axis=1)

        if framerate != 16000:
            indices = np.round(np.arange(0, len(arr), framerate / 16000)).astype(int)
            arr = arr[indices[indices < len(arr)]]

        return arr

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No audio path provided"}), file=sys.stderr)
        sys.exit(1)

    audio_path = sys.argv[1]
    lang_raw = sys.argv[2].strip().lower() if len(sys.argv) > 2 and sys.argv[2] != "auto" else None

    # Map tribal / low-resource dialects to regional phonetic baselines, or let Whisper auto-detect
    WHISPER_LANG_MAP = {
        "gondi": "te",
        "gon": "te",
        "koya": "te",
        "koy": "te",
        "kolami": "te",
        "lambadi": "te",
        "lam": "te",
        "santhali": "hi",
        "sat": "hi",
        "kurukh": "hi",
        "kru": "hi",
        "telugu": "te",
        "hindi": "hi",
        "english": "en",
        "tamil": "ta",
        "kannada": "kn",
        "malayalam": "ml",
        "marathi": "mr",
        "bengali": "bn",
        "gujarati": "gu",
        "odia": "or",
        "punjabi": "pa",
        "urdu": "ur",
        "assamese": "as",
    }

    try:
        import whisper
        model = whisper.load_model("base")
        arr = read_wav_np(audio_path)
        kwargs = {"fp16": False}

        if lang_raw:
            if lang_raw in whisper.tokenizer.LANGUAGES:
                kwargs["language"] = lang_raw
            elif lang_raw in WHISPER_LANG_MAP and WHISPER_LANG_MAP[lang_raw] in whisper.tokenizer.LANGUAGES:
                kwargs["language"] = WHISPER_LANG_MAP[lang_raw]
            # else: do not pass language, let Whisper auto-detect spoken speech

        result = model.transcribe(arr, **kwargs)
        output = {
            "success": True,
            "transcript": result.get("text", "").strip(),
            "language": result.get("language", "auto"),
            "model": "whisper-base-local",
        }
        print(json.dumps(output))
    except Exception as e:
        print(json.dumps({"success": False, "error": str(e)}), file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()
