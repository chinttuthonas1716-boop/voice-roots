from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.word_cards import WORD_TRANSLATIONS, router

app = FastAPI()
app.include_router(router)
client = TestClient(app)


def test_all_word_cards_preserve_script_reading_and_subtitle():
    for english, entries in WORD_TRANSLATIONS.items():
        for language, (native, reading) in entries.items():
            response = client.get("/api/v1/word-translations", params={
                "word": english, "target_language": language,
            })
            assert response.status_code == 200
            assert response.json() == {
                "translated_text": native, "transliteration": reading,
                "english_subtitle": english, "target_language": language,
            }


def test_missing_entry_does_not_substitute_another_language():
    response = client.get("/api/v1/word-translations?word=forest&target_language=kfa")
    assert response.status_code == 404


def test_web_alias_and_normalization():
    response = client.get("/api/v1/word-translations?word=%20WATER%20&target_language=KOY")
    assert response.json()["target_language"] == "kff"
    assert response.json()["english_subtitle"] == "water"


def test_gondi_to_tulu_with_english_subtitle():
    from translation_service import translation_manager

    for form in ("𑵬𑶐𑶈", "yēr"):
        result = translation_manager.translate(form, "Gondi", "Tulu")
        assert result.translated_text == "ನೀರ್"
        assert result.english_subtitle == "water"
        assert result.transliteration
        assert not result.verified


def test_lookup_is_scoped_to_the_declared_source():
    response = client.get("/api/v1/word-translations", params={
        "word": "yēr", "source_language": "te", "target_language": "tcy",
    })
    assert response.status_code == 404


def test_each_registered_language_has_a_water_card():
    from language_registry import language_registry
    from translation_service import translation_manager

    for entry in language_registry.get_all_capabilities():
        if entry["code"] == "en":
            continue
        result = translation_manager.translate("water", "en", entry["code"])
        assert result.translated_text == WORD_TRANSLATIONS["water"][entry["code"]][0]
        assert result.english_subtitle == "water"
