import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app import speech_output
from transcription_service import LocalWhisperTranscriptionProvider, TranscriptionProviderError


app = FastAPI()
app.include_router(speech_output.router)
client = TestClient(app)


def test_synthesis_requires_a_matching_installed_voice(monkeypatch):
    monkeypatch.setattr(speech_output, "installed_voices", lambda: ("say", {"en": "Samantha"}))
    assert client.get("/api/v1/speech/voices").json()["languages"] == ["en"]
    assert client.post("/api/v1/speech/synthesize", json={"text": "yēr", "language": "gon"}).status_code == 422
    assert client.post("/api/v1/speech/synthesize", json={"text": "  ", "language": "en"}).status_code == 422


def test_unsupported_spoken_language_is_reported(monkeypatch):
    monkeypatch.setattr("transcription_service.shutil.which", lambda name: "/usr/bin/ffmpeg")
    with pytest.raises(TranscriptionProviderError, match="speaker transcript"):
        LocalWhisperTranscriptionProvider().transcribe("unused.wav", language="Gondi")
