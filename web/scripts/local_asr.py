#!/usr/bin/env python3
"""Local Whisper ASR fallback script for Voice Roots web server.
Reads WAV audio directly using the Python standard library without requiring external ffmpeg.
"""
import sys
import json
import os
import subprocess
import tempfile
import wave
import numpy as np

def read_wav_np(path: str) -> np.ndarray:
    wav_path = path
    temp_files_to_clean = []

    is_valid_wav = False
    try:
        with wave.open(path, "rb") as test_w:
            if test_w.getnframes() > 0:
                is_valid_wav = True
    except Exception:
        is_valid_wav = False

    if not is_valid_wav and os.path.exists("/usr/bin/afconvert"):
        # Detect true container format via magic bytes
        true_ext = None
        try:
            with open(path, "rb") as f:
                header = f.read(12)
            if header[:3] == b"ID3" or header[:2] in (b"\xff\xfb", b"\xff\xf3", b"\xff\xf2"):
                true_ext = ".mp3"
            elif len(header) >= 8 and header[4:8] == b"ftyp":
                true_ext = ".m4a"
            elif header[:4] == b"OggS":
                true_ext = ".ogg"
            elif header[:4] == b"fLaC":
                true_ext = ".flac"
        except Exception:
            pass

        convert_input = path
        if true_ext and not path.lower().endswith(true_ext):
            fd_in, tmp_typed = tempfile.mkstemp(suffix=true_ext)
            os.close(fd_in)
            import shutil
            shutil.copyfile(path, tmp_typed)
            convert_input = tmp_typed
            temp_files_to_clean.append(tmp_typed)

        fd, temp_wav = tempfile.mkstemp(suffix=".wav")
        os.close(fd)
        temp_files_to_clean.append(temp_wav)

        cmd = ["/usr/bin/afconvert", "-f", "WAVE", "-d", "LEI16@16000", "-c", "1", convert_input, temp_wav]
        res = subprocess.run(cmd, capture_output=True)
        if res.returncode == 0 and os.path.exists(temp_wav):
            wav_path = temp_wav

    try:
        with wave.open(wav_path, "rb") as w:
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
    finally:
        for f in temp_files_to_clean:
            if os.path.exists(f):
                try:
                    os.remove(f)
                except Exception:
                    pass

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
