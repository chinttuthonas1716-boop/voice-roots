"""English subtitles and native spellings for the word translator."""

import json
from pathlib import Path

from fastapi import APIRouter, HTTPException

router = APIRouter()

# Word cards use the spelling and reading recorded for the selected language.
WORD_TRANSLATIONS = json.loads(Path(__file__).with_name("word_translations.json").read_text(encoding="utf-8"))
WORD_LANGUAGE_ALIASES = {"koy": "kff", "lam": "lmn"}


def lookup_word(word: str, source_language: str, target_language: str):
    """Match a complete native spelling or reading within the declared source language."""
    def normalize_code(value: str) -> str:
        code = value.strip().lower()
        return WORD_LANGUAGE_ALIASES.get(code, code)

    source = normalize_code(source_language)
    target = normalize_code(target_language)
    normalized = word.strip().casefold()
    matches = [
        (meaning, entries)
        for meaning, entries in WORD_TRANSLATIONS.items()
        if any(form and form.casefold() == normalized for form in entries.get(source, ()))
    ]
    if len(matches) != 1:
        return None
    meaning, entries = matches[0]
    if target not in entries:
        return None
    native, reading = entries[target]
    return {
        "target_language": target,
        "translated_text": native,
        "transliteration": reading,
        "english_subtitle": meaning,
    }


@router.get("/api/v1/word-translations")
def word_translation(word: str, target_language: str, source_language: str = "en"):
    card = lookup_word(word, source_language, target_language)
    if card is None:
        raise HTTPException(status_code=404, detail="No word entry for this language and meaning.")
    return card


@router.get("/api/v1/word-translations/languages/{code}")
def list_word_cards(code: str):
    """List available dictionary entries for the selected language."""
    code = code.strip().lower()
    code = WORD_LANGUAGE_ALIASES.get(code, code)
    cards = [
        {"english_subtitle": meaning, "translated_text": forms[code][0],
         "transliteration": forms[code][1]}
        for meaning, forms in WORD_TRANSLATIONS.items() if code in forms
    ]
    if not cards:
        raise HTTPException(404, "No dictionary entries for this language.")
    return {"language": code, "entries": cards}
