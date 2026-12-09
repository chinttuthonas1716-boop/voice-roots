"""Render a temporary synthetic WAV with an installed voice for the requested language."""
import re
import shutil
import subprocess
import sys
from functools import lru_cache
from pathlib import Path
from tempfile import TemporaryDirectory

from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel, Field

router = APIRouter()


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1000)
    language: str = Field(min_length=2, max_length=64)


@lru_cache(maxsize=1)
def installed_voices() -> tuple[str, dict[str, str]]:
    if sys.platform == "darwin":
        engine = "say"
        command = [engine, "-v", "?"]
    else:
        engine = "espeak-ng"
        command = [engine, "--voices"]
    if not shutil.which(engine):
        raise HTTPException(503, "No local speech synthesis engine is installed.")
    try:
        listing = subprocess.run(command, capture_output=True, text=True, timeout=10, check=True)
    except (OSError, subprocess.SubprocessError) as exc:
        raise HTTPException(503, "Installed speech voices could not be listed.") from exc

    voices = {}
    for line in listing.stdout.splitlines():
        if engine == "say":
            match = re.match(r"^(.+?)\s+([a-z]{2,3})_[A-Z]{2}\s+#", line)
            if match:
                name, code = match.groups()
                voices.setdefault(code, name.strip())
                if code == "en" and name.startswith("Samantha"):
                    voices[code] = name.strip()
        else:
            columns = line.split()
            if len(columns) >= 4 and columns[0].isdigit():
                tag = columns[1]
                code = tag.split("-")[0]
                if tag == code or code not in voices:
                    voices[code] = tag
    return engine, voices


@router.get("/api/v1/speech/voices")
def speech_voices():
    engine, voices = installed_voices()
    return {"provider": engine, "languages": sorted(voices)}


@router.post("/api/v1/speech/synthesize", response_class=Response,
             responses={200: {"content": {"audio/wav": {}}}})
def synthesize(payload: SpeechRequest):
    text = payload.text.strip()
    if not text or "[[" in text or "\x00" in text:
        raise HTTPException(422, "Provide plain text to speak.")
    engine, voices = installed_voices()
    code = payload.language.strip().lower()
    if code not in voices:
        raise HTTPException(422, "No installed voice for the requested language.")
    with TemporaryDirectory() as directory:
        wav = Path(directory, "speech.wav")
        source = Path(directory, "text.txt")
        source.write_text(text, encoding="utf-8")
        if engine == "say":
            command = [engine, "-v", voices[code], "-o", str(wav), "--file-format=WAVE",
                       "--data-format=LEI16@16000", "-f", str(source)]
        else:
            command = [engine, "-b", "1", "-v", voices[code], "-w", str(wav), "-f", str(source)]
        try:
            subprocess.run(command, check=True, capture_output=True, timeout=45)
            audio = wav.read_bytes()
            if audio[:4] != b"RIFF" or audio[8:12] != b"WAVE" or len(audio) <= 44:
                raise ValueError("Missing WAV output")
        except (ValueError, OSError, subprocess.SubprocessError) as exc:
            raise HTTPException(503, "The installed voice could not generate audio.") from exc
    return Response(audio, media_type="audio/wav", headers={"Cache-Control": "no-store",
                    "Content-Language": code, "X-Audio-Origin": "synthetic"})
