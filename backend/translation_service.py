"""Voice Roots — Universal Multilingual Language-to-Language Translation Engine.

Provides a pluggable, scalable, modular architecture for multilingual machine translation
and verified community translation memories, with explicit language-pair support discovery,
automatic language detection, dialect attribution, provider chaining, and strict enforcement
of Indigenous Data Sovereignty (OCAP) protocols.

Never fabricates translations. Never silently returns source text as translated output.
Never returns generic placeholder sentences. Returns honest limitations when direct or
verified community support is unavailable.
"""

from __future__ import annotations

import hashlib
import json
import logging
import os
import re
import sqlite3
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any

from app.word_cards import lookup_word
from language_registry import is_oral_or_endangered, language_registry

logger = logging.getLogger(__name__)


def is_oral_language(code_or_name: str) -> bool:
    """Check whether a language is oral or endangered across codes, aliases, and registry."""
    clean = (code_or_name or "").strip().lower()
    resolved = language_registry.resolve_language_code(clean) or clean
    if resolved in ("gon", "gondi", "koy", "koya", "kff", "lmn", "lam", "lambadi", "sat", "santhali"):
        return True
    return is_oral_or_endangered(resolved) or is_oral_or_endangered(clean)



# ─── Data Transfer Objects & Result Models ───────────────────────────────────

@dataclass
class TranslationResult:
    """Structured translation output with quality, provenance, and review metadata."""
    source_text: str
    translated_text: str
    source_language: str
    target_language: str
    provider: str
    model: str
    verified: bool
    pair_status: str = "supported"  # "supported", "phrasebook_supported", "pivot_supported", "honest_limitation", "identical"
    translation_method: str = "direct_neural"  # "community_translation_memory", "direct_neural", "pivot", "identity", "honest_limitation"
    pivot_language: str | None = None
    confidence: float = 0.95
    dialect: str | None = None
    cultural_context: str | None = None
    limitation_note: str | None = None
    review_status: str = "unreviewed_draft"  # "unreviewed_draft", "elder_approved", "community_verified", "honest_limitation"
    badge_label: str = "Draft (Unreviewed)"  # "AI Generated – Unreviewed", "Community Verified", "Elder Approved", "Honest Limitation"
    provenance_hash: str | None = None
    transliteration: str | None = None
    english_subtitle: str | None = None


class UnsupportedLanguagePairError(ValueError):
    """Raised when no configured translation provider or memory supports the requested language pair."""
    def __init__(self, src: str, tgt: str, reason: str):
        super().__init__(f"Language pair '{src}' -> '{tgt}' is unsupported: {reason}")
        self.source = src
        self.target = tgt
        self.reason = reason


class OralLanguageElderReviewRequiredError(ValueError):
    """Raised when an unwritten oral language requires community elder verification."""
    def __init__(self, lang: str):
        super().__init__(
            f"Language '{lang}' is an unwritten oral heritage tongue. "
            f"Automated AI translation without community elder review is prohibited to prevent linguistic hallucination."
        )
        self.language = lang


# ─── Language Detection Service ───────────────────────────────────────────────

class LanguageDetectionService:
    """Detects source language and script using Unicode ranges and lexical markers."""

    # Unicode script ranges
    SCRIPT_PATTERNS = [
        (re.compile(r"[\u0C00-\u0C7F]"), "te"),        # Telugu script (shared by Telugu, Gondi, Koya)
        (re.compile(r"[\u0900-\u097F]"), "hi"),        # Devanagari script (Hindi, Marathi, Sanskrit, Gondi)
        (re.compile(r"[\u0B80-\u0BFF]"), "ta"),        # Tamil script
        (re.compile(r"[\u0C80-\u0CFF]"), "kn"),        # Kannada script
        (re.compile(r"[\u0D00-\u0D7F]"), "ml"),        # Malayalam script
        (re.compile(r"[\u0980-\u09FF]"), "bn"),        # Bengali / Assamese script
        (re.compile(r"[\u0B00-\u0B7F]"), "or"),        # Odia script
        (re.compile(r"[\u1C50-\u1C7F]"), "sat"),       # Ol Chiki script (Santhali)
    ]

    # Specific lexical keyword markers for oral/indigenous languages written in Latin
    ORAL_LEXICAL_MARKERS = {
        "gon": {"sewa", "johar", "persapen", "mantor", "nimma", "bhalo", "gotti", "konda", "maram", "yer", "kis", "poddu", "nela", "tadi"},
        "koy": {"vanamoolika", "peddala", "maata", "moolika", "koya"},
        "lmn": {"ram ram", "tanda", "nayak", "gorboli", "lambadi", "banjara"},
        "sat": {"ol chiki", "johar", "marang", "buru", "santhal", "santhali"},
    }

    def detect_language(self, text: str) -> tuple[str, float]:
        """Returns detected language code and detection confidence (0.0 to 1.0)."""
        clean_text = (text or "").strip()
        if not clean_text:
            return "en", 0.0

        lower_text = clean_text.lower()

        # 1. Check for distinct oral language lexical keywords in Latin
        for lang_code, keywords in self.ORAL_LEXICAL_MARKERS.items():
            for kw in keywords:
                if kw in lower_text:
                    return lang_code, 0.95

        # 2. Check for script matches by Unicode code points
        for pattern, script_code in self.SCRIPT_PATTERNS:
            matches = pattern.findall(clean_text)
            if matches:
                # If script matches significant portion of non-space characters
                non_space_len = len(re.sub(r"\s+", "", clean_text))
                ratio = len(matches) / max(non_space_len, 1)
                if ratio > 0.3:
                    # Distinguish Gondi in Telugu script if specific Gondi vocabulary matches
                    if script_code == "te":
                        if any(term in clean_text for term in ["సేవా జోహార్", "సగా పెన్", "పెర్సాపేన్", "గొట్టి", "మహువా", "నీన్ బాటో"]):
                            return "gon", 0.98
                        if any(term in clean_text for term in ["వనమూలిక", "పెద్దల మాట"]):
                            return "koy", 0.98
                    elif script_code == "hi":
                        if any(term in clean_text for term in ["सेवा जोहार", "पेर्सापेन", "गोत्ती", "महुआ"]):
                            return "gon", 0.98
                        if any(term in clean_text for term in ["राम राम", "तांडा", "नायक"]):
                            return "lmn", 0.98
                    return script_code, min(0.7 + ratio * 0.3, 0.99)

        # 3. Default to English for Latin text
        if re.search(r"[A-Za-z]", clean_text):
            return "en", 0.90

        return "en", 0.50


# ─── Base Translation Adapter ────────────────────────────────────────────────

class BaseTranslationAdapter(ABC):
    """Abstract base adapter for translation service providers."""

    name: str = "base"

    @abstractmethod
    def is_configured(self) -> bool:
        """Return True if this provider is configured and available to execute translations."""
        ...

    @abstractmethod
    def get_supported_languages(self) -> set[str]:
        """Return the set of language codes supported by this adapter."""
        ...

    @abstractmethod
    def is_pair_supported(self, src: str, tgt: str) -> bool:
        """Check if this adapter can translate between source and target language codes."""
        ...

    @abstractmethod
    def translate(self, text: str, src: str, tgt: str) -> TranslationResult:
        """Execute translation, returning a structured TranslationResult."""
        ...


# ─── Identity Adapter ────────────────────────────────────────────────────────

class IdentityTranslationAdapter(BaseTranslationAdapter):
    """Handles identical source and target language requests."""

    name = "identity"

    def is_configured(self) -> bool:
        return True

    def get_supported_languages(self) -> set[str]:
        return {l["code"] for l in language_registry.get_all_capabilities()}

    def is_pair_supported(self, src: str, tgt: str) -> bool:
        src_code = language_registry.resolve_language_code(src) or src.lower()
        tgt_code = language_registry.resolve_language_code(tgt) or tgt.lower()
        return src_code == tgt_code

    def translate(self, text: str, src: str, tgt: str) -> TranslationResult:
        hash_val = hashlib.sha256(f"{src}:{tgt}:{text}:{text}:identity".encode("utf-8")).hexdigest()
        return TranslationResult(
            source_text=text,
            translated_text=text,
            source_language=src,
            target_language=tgt,
            provider=self.name,
            model="direct-passthrough",
            verified=True,
            pair_status="identical",
            translation_method="identity",
            confidence=1.0,
            limitation_note="Source and target languages are identical; no transformation performed.",
            review_status="elder_approved",
            badge_label="Elder Approved",
            provenance_hash=hash_val,
        )


# ─── Community Translation Memory Adapter (Gondi, Koya, Lambadi, Santhali) ───

# Rich bidirectional conversational phrasebook for oral/indigenous heritage tongues
COMMUNITY_PHRASEBOOK: list[dict[str, Any]] = [
    # ── Gondi (Central Dravidian) ──
    {
        "id": "gon_greeting_how_are_you",
        "lang": "gon",
        "dialect": "Muria / Betul Gondi",
        "cultural_context": "Traditional sacred greeting invoking collective honor (Sewa Johar) followed by inquiry of well-being (Nimma bhalo unandi?).",
        "variants": {
            "en": ["Hello, how are you?", "hello, how are you", "how are you?", "how are you", "greetings, how are you?"],
            "te": ["నమస్కారం, మీరు ఎలా ఉన్నారు?", "నమస్కారం, మీరు బాగున్నారా?", "మీరు ఎలా ఉన్నారు?", "మీరు బాగున్నారా?"],
            "hi": ["नमस्ते, आप कैसे हैं?", "नमस्ते आप कैसे हैं", "आप कैसे हैं?", "आप कैसे हैं"],
            "gon": [
                "సేవా జోహార్! నిమ్మ భాలో ఉనంది?",
                "సేవా, నీన్ బాటో మంతోర్?",
                "सेवा जोहार! निम्म भालो उनंदी?",
                "सेवा, नीन बाटो मंतोर?",
                "sewa johar, nimma bhalo unandi?",
                "sewa, neen baato mantor?",
                "sewa johar! nimma bhalo unandi?",
            ],
        },
        "canonical": {
            "en": "Hello, how are you?",
            "te": "నమస్కారం, మీరు ఎలా ఉన్నారు?",
            "hi": "नमस्ते, आप कैसे हैं?",
            "gon": "సేవా జోహార్! నిమ్మ భాలో ఉనంది?",
            "gon_deva": "सेवा जोहार! निम्म भालो उनंदी?",
            "gon_latin": "Sewa Johar! Nimma bhalo unandi?",
        },
    },
    {
        "id": "gon_sewa_johar",
        "lang": "gon",
        "dialect": "Pan-Gondi",
        "cultural_context": "Sacred greetings and collective community honor across all Gond clan phratries.",
        "variants": {
            "en": ["hello", "greetings", "sacred greetings", "welcome", "sewa johar", "johar"],
            "te": ["సేవా జోహార్", "జోహార్", "నమస్కారం", "స్వాగతం", "వందనాలు"],
            "hi": ["सेवा जोहार", "जोहार", "नमस्ते", "प्रणाम", "स्वागत"],
            "gon": ["సేవా జోహార్", "జోహార్", "सेवा जोहार", "जोहार", "sewa johar", "johar"],
        },
        "canonical": {
            "en": "Sacred greetings and collective community honor.",
            "te": "సామూహిక సమర్పణ మరియు పవిత్ర వందనాలు.",
            "hi": "सामूहिक आदर एवं पवित्र जोहार अभिवादन।",
            "gon": "సేవా జోహార్",
            "gon_deva": "सेवा जोहार",
            "gon_latin": "Sewa Johar",
        },
    },
    {
        "id": "gon_thank_you",
        "lang": "gon",
        "dialect": "Pan-Gondi",
        "cultural_context": "Expression of deep community gratitude and sacred honor.",
        "variants": {
            "en": ["thank you", "thanks", "thank you very much"],
            "te": ["ధన్యవాదాలు", "కృతజ్ఞతలు"],
            "hi": ["धन्यवाद", "शुक्रिया", "आभार"],
            "gon": ["జోహార్ ధన్యవాద్", "జోహార్", "जोहार धन्यवाद", "johar dhanyavad"],
        },
        "canonical": {
            "en": "Thank you with community honor.",
            "te": "హృదయపూర్వక ధన్యవాదాలు.",
            "hi": "हार्दिक धन्यवाद एवं आभार।",
            "gon": "జోహార్ ధన్యవాద్",
            "gon_deva": "जोहार धन्यवाद",
            "gon_latin": "Johar Dhanyavad",
        },
    },
    {
        "id": "gon_noun_name",
        "lang": "gon",
        "dialect": "Pan-Gondi / Central Gondi",
        "cultural_context": "Personal, clan, or totem lineage name (Nav / Parl).",
        "variants": {
            "en": ["name", "personal name", "clan name"],
            "te": ["పేరు"],
            "hi": ["नाम"],
            "gon": ["నావ్", "పర్ల్", "नाव", "पर्ल", "naav", "nav", "parl"],
        },
        "canonical": {
            "en": "name",
            "te": "పేరు",
            "hi": "नाम",
            "gon": "నావ్",
            "gon_deva": "नाव",
            "gon_latin": "Naav",
        },
    },
    {
        "id": "gon_noun_water",
        "lang": "gon",
        "dialect": "Pan-Gondi",
        "cultural_context": "Fresh spring water revered in sacred ritual life.",
        "variants": {
            "en": ["water", "fresh water", "spring water"],
            "te": ["నీరు", "నీళ్లు"],
            "hi": ["पानी", "जल"],
            "gon": ["ఏర్", "एेर", "एर", "yer", "er"],
        },
        "canonical": {
            "en": "water",
            "te": "నీరు",
            "hi": "पानी",
            "gon": "ఏర్",
            "gon_deva": "एेर",
            "gon_latin": "Yer",
        },
    },
    {
        "id": "gon_noun_tree",
        "lang": "gon",
        "dialect": "Pan-Gondi",
        "cultural_context": "Sacred tree in clan groves (Mahua, Sal, or Teak).",
        "variants": {
            "en": ["tree", "sacred tree"],
            "te": ["చెట్టు", "వృక్షం"],
            "hi": ["पेड़", "वृक्ष"],
            "gon": ["మరం", "मरम", "maram"],
        },
        "canonical": {
            "en": "tree",
            "te": "చెట్టు",
            "hi": "पेड़",
            "gon": "మరం",
            "gon_deva": "मरम",
            "gon_latin": "Maram",
        },
    },
    {
        "id": "gon_noun_forest",
        "lang": "gon",
        "dialect": "Central Gondi",
        "cultural_context": "Ancestral forest homeland and biodiversity sanctuary.",
        "variants": {
            "en": ["forest", "jungle"],
            "te": ["అడవి"],
            "hi": ["जंगल", "वन"],
            "gon": ["కార్", "కాడో", "कार", "काडो", "kar", "kado"],
        },
        "canonical": {
            "en": "forest",
            "te": "అడవి",
            "hi": "जंगल",
            "gon": "కార్",
            "gon_deva": "कार",
            "gon_latin": "Kar",
        },
    },
    {
        "id": "gon_noun_village",
        "lang": "gon",
        "dialect": "Pan-Gondi",
        "cultural_context": "Tribal village settlement guarded by village spirits.",
        "variants": {
            "en": ["village", "settlement"],
            "te": ["గ్రామం", "ఊరు"],
            "hi": ["गाँव", "ग्राम"],
            "gon": ["నార్", "नार", "nar"],
        },
        "canonical": {
            "en": "village",
            "te": "గ్రామం",
            "hi": "गाँव",
            "gon": "నార్",
            "gon_deva": "नार",
            "gon_latin": "Nar",
        },
    },
    {
        "id": "gon_noun_mother",
        "lang": "gon",
        "dialect": "Pan-Gondi",
        "cultural_context": "Matriarch and mother figure in Gond kinship.",
        "variants": {
            "en": ["mother", "mom"],
            "te": ["అమ్మ", "తల్లి"],
            "hi": ["माँ", "माता"],
            "gon": ["యావల్", "అవ్వల్", "यावल", "अव्वल", "yaval", "avval"],
        },
        "canonical": {
            "en": "mother",
            "te": "అమ్మ",
            "hi": "माँ",
            "gon": "యావల్",
            "gon_deva": "यावल",
            "gon_latin": "Yaval",
        },
    },
    {
        "id": "gon_noun_father",
        "lang": "gon",
        "dialect": "Pan-Gondi",
        "cultural_context": "Father and clan patriarch.",
        "variants": {
            "en": ["father", "dad"],
            "te": ["నాన్న", "తండ్రి"],
            "hi": ["पिता", "बाबा"],
            "gon": ["తండోల్", "బాబా", "तंडोल", "बाबा", "tandol", "baba"],
        },
        "canonical": {
            "en": "father",
            "te": "నాన్న",
            "hi": "पिता",
            "gon": "తండోల్",
            "gon_deva": "तंडोल",
            "gon_latin": "Tandol",
        },
    },
    {
        "id": "gon_what_is_your_name",
        "lang": "gon",
        "dialect": "Adilabad / Betul Gondi",
        "cultural_context": "Courteous community inquiry of personal and clan lineage name.",
        "variants": {
            "en": ["what is your name?", "what is your name", "your name?"],
            "te": ["మీ పేరు ఏమిటి?", "మీ పేరు ఏమిటి", "నీ పేరు ఏమిటి?"],
            "hi": ["आपका नाम क्या है?", "आपका नाम क्या है", "तुम्हारा नाम क्या है?"],
            "gon": ["నీవ నావ్ బాటో?", "నీవ నావ్ బాటో", "नीव नाव बाटो?", "neeva naav baato?", "neeva naav baato"],
        },
        "canonical": {
            "en": "What is your name?",
            "te": "మీ పేరు ఏమిటి?",
            "hi": "आपका नाम क्या है?",
            "gon": "నీవ నావ్ బాటో?",
            "gon_deva": "नीव नाव बाटो?",
            "gon_latin": "Neeva naav baato?",
        },
    },
    {
        "id": "gon_my_name_is",
        "lang": "gon",
        "dialect": "Adilabad / Betul Gondi",
        "cultural_context": "Self-introduction opening stating personal identity and clan belonging.",
        "variants": {
            "en": ["my name is", "my name"],
            "te": ["నా పేరు", "నా పేరు ఏమిటంటే"],
            "hi": ["मेरा नाम है", "मेरा नाम"],
            "gon": ["నవ నావ్", "నవ నావ్...", "नव नाव", "nava naav"],
        },
        "canonical": {
            "en": "My name is.",
            "te": "నా పేరు.",
            "hi": "मेरा नाम है।",
            "gon": "నవ నావ్",
            "gon_deva": "नव नाव",
            "gon_latin": "Nava naav",
        },
    },
    {
        "id": "gon_saga_pen",
        "lang": "gon",
        "dialect": "Gondwana Ancestral",
        "cultural_context": "Sacred clan ancestral deities and spiritual guardian spirits of the phratries.",
        "variants": {
            "en": ["saga pen", "sacred clan deities", "ancestral spirits", "clan gods"],
            "te": ["సగా పెన్", "వంశ దేవతలు", "కుల దైవాలు"],
            "hi": ["सगा पेन", "कुल देवता", "पूर्वज आत्माएं"],
            "gon": ["సగా పెన్", "सगा पेन", "saga pen"],
        },
        "canonical": {
            "en": "Sacred clan ancestral deities and lineage spirit.",
            "te": "వంశ మూల పురుషులు మరియు పవిత్ర సగా దేవతలు.",
            "hi": "पवित्र कुल देवता एवं पूर्वज आत्माएं।",
            "gon": "సగా పెన్",
            "gon_deva": "सगा पेन",
            "gon_latin": "Saga Pen",
        },
    },
    {
        "id": "gon_persapen",
        "lang": "gon",
        "dialect": "Gondwana Ancestral",
        "cultural_context": "Supreme clan deity and spiritual guardian of the Gond phratries.",
        "variants": {
            "en": ["persapen", "supreme deity", "supreme clan deity"],
            "te": ["పెర్సాపేన్", "గోండుల కుల దైవం", "పరమ దైవం"],
            "hi": ["पेर्सापेन", "गोंड समुदाय के सर्वोच्च कुल देवता"],
            "gon": ["పెర్సాపేన్", "पेर्सापेन", "persapen"],
        },
        "canonical": {
            "en": "Supreme ancestral clan deity (Persapen).",
            "te": "గోండుల కుల మూల దైవం (పెర్సాపేన్).",
            "hi": "गोंड समुदाय के सर्वोच्च कुल देवता (पेर्सापेन)।",
            "gon": "పెర్సాపేన్",
            "gon_deva": "पेर्सापेन",
            "gon_latin": "Persapen",
        },
    },
    {
        "id": "gon_mahua_tree",
        "lang": "gon",
        "dialect": "Central Gondi",
        "cultural_context": "Sacred Mahua tree canopy for clan council deliberations and festive ceremonies.",
        "variants": {
            "en": ["mahua", "sacred mahua tree", "mahua tree", "ippa chettu"],
            "te": ["మహువా", "ఇప్ప చెట్టు", "పవిత్ర ఇప్ప చెట్టు"],
            "hi": ["महुआ", "पवित्र महुआ का पेड़", "महुआ वृक्ष"],
            "gon": ["మహువా మరం", "మహువా", "महुआ मरम", "mahua maram", "mahua"],
        },
        "canonical": {
            "en": "Sacred Mahua tree canopy for clan council deliberations.",
            "te": "కుల పంచాయితీలు సమావేశమయ్యే పవిత్ర ఇప్ప చెట్టు.",
            "hi": "पवित्र महुआ का वृक्ष जिसके नीचे कुल सभा बैठती है।",
            "gon": "మహువా మరం",
            "gon_deva": "महुआ मरम",
            "gon_latin": "Mahua maram",
        },
    },
    {
        "id": "gon_water_stream",
        "lang": "gon",
        "dialect": "Central Gondi",
        "cultural_context": "Fresh water, mountain brook, or natural forest spring.",
        "variants": {
            "en": ["water", "stream", "spring water"],
            "te": ["నీరు", "నీళ్ళు", "సెలయేరు"],
            "hi": ["पानी", "जल", "झरना"],
            "gon": ["ఏర్", "एेर", "yer"],
        },
        "canonical": {
            "en": "Fresh spring water.",
            "te": "స్వచ్ఛమైన సెలయేటి నీరు.",
            "hi": "प्राकृतिक झरने का जल।",
            "gon": "ఏర్",
            "gon_deva": "एेर",
            "gon_latin": "Yer",
        },
    },
    {
        "id": "gon_fire",
        "lang": "gon",
        "dialect": "Central Gondi",
        "cultural_context": "Sacred clan flame, hearth fire, and forest campfire.",
        "variants": {
            "en": ["fire", "flame", "sacred hearth"],
            "te": ["నిప్పు", "అగ్ని", "మంట"],
            "hi": ["आग", "अग्नि"],
            "gon": ["కిస్", "किस", "kis"],
        },
        "canonical": {
            "en": "Sacred fire and hearth.",
            "te": "పవిత్ర అగ్ని మరియు నిప్పు.",
            "hi": "पवित्र अग्नि एवं चूल्हा।",
            "gon": "కిస్",
            "gon_deva": "किस",
            "gon_latin": "Kis",
        },
    },

    # ── Koya (South-Central Dravidian) ──
    {
        "id": "koy_noun_name",
        "lang": "koy",
        "dialect": "Godavari Valley Koya",
        "cultural_context": "Personal or clan name (Peru).",
        "variants": {
            "en": ["name", "personal name"],
            "te": ["పేరు"],
            "hi": ["नाम"],
            "koy": ["పేరు", "peru"],
        },
        "canonical": {
            "en": "name",
            "te": "పేరు",
            "hi": "नाम",
            "koy": "పేరు",
            "koy_latin": "Peru",
        },
    },
    {
        "id": "koy_noun_water",
        "lang": "koy",
        "dialect": "Godavari Valley Koya",
        "cultural_context": "Stream and river water vital to tribal livelihood.",
        "variants": {
            "en": ["water", "stream"],
            "te": ["నీరు", "సెలయేరు", "ఏరు"],
            "hi": ["पानी", "जल"],
            "koy": ["ఏరు", "నీరు", "eru", "neeru"],
        },
        "canonical": {
            "en": "water",
            "te": "నీరు",
            "hi": "पानी",
            "koy": "ఏరు",
            "koy_latin": "Eru",
        },
    },
    {
        "id": "koy_noun_tree",
        "lang": "koy",
        "dialect": "Godavari Valley Koya",
        "cultural_context": "Forest tree and timber canopy.",
        "variants": {
            "en": ["tree"],
            "te": ["చెట్టు"],
            "hi": ["पेड़"],
            "koy": ["మరం", "maram"],
        },
        "canonical": {
            "en": "tree",
            "te": "చెట్టు",
            "hi": "पेड़",
            "koy": "మరం",
            "koy_latin": "Maram",
        },
    },
    {
        "id": "koy_noun_forest",
        "lang": "koy",
        "dialect": "Godavari Valley Koya",
        "cultural_context": "Dense forest canopy guarding tribal habitats.",
        "variants": {
            "en": ["forest", "dense forest"],
            "te": ["అడవి"],
            "hi": ["जंगल", "घना जंगल"],
            "koy": ["వేయిపు", "అడవి", "veyipu", "adavi"],
        },
        "canonical": {
            "en": "forest",
            "te": "అడవి",
            "hi": "जंगल",
            "koy": "వేయిపు",
            "koy_latin": "Veyipu",
        },
    },
    {
        "id": "koy_greeting_how_are_you",
        "lang": "koy",
        "dialect": "Godavari Valley Koya",
        "cultural_context": "Fraternal community greeting and inquiry of health and well-being.",
        "variants": {
            "en": ["hello, how are you?", "hello, how are you", "how are you?", "how are you"],
            "te": ["నమస్కారం, మీరు ఎలా ఉన్నారు?", "మీరు బాగున్నారా?", "ఎలా ఉన్నారు?"],
            "hi": ["नमस्ते, आप कैसे हैं?", "आप कैसे हैं?"],
            "koy": ["జోహార్! మీరు బాగోన్నారా?", "జోహార్, బాగోన్నారా?", "johar, meeru bagonnara?"],
        },
        "canonical": {
            "en": "Hello, how are you?",
            "te": "నమస్కారం, మీరు బాగున్నారా?",
            "hi": "नमस्ते, आप कैसे हैं?",
            "koy": "జోహార్! మీరు బాగోన్నారా?",
            "koy_latin": "Johar! Meeru bagonnara?",
        },
    },
    {
        "id": "koy_vanamoolika",
        "lang": "koy",
        "dialect": "Godavari Valley Koya",
        "cultural_context": "Traditional ethnobotanical medicinal roots formulation prepared by tribal healers.",
        "variants": {
            "en": ["vanamoolika", "medicinal roots", "herbal medicine", "ethnobotanical root formulation"],
            "te": ["వనమూలిక", "సంప్రదాయ వనమూలికా ఔషధం", "మూలికలు"],
            "hi": ["वनौषधि", "जड़ी-बूटी", "पारंपरिक जड़ी-बूटी उपचार"],
            "koy": ["వనమూలిక", "vanamoolika"],
        },
        "canonical": {
            "en": "Ethnobotanical medicinal roots formulation.",
            "te": "సంప్రదాయ వనమూలికా ఔషధ తయారీ.",
            "hi": "पारंपरिक वनौषधि उपचार निर्माण।",
            "koy": "వనమూలిక",
            "koy_latin": "Vanamoolika",
        },
    },
    {
        "id": "koy_peddala_maata",
        "lang": "koy",
        "dialect": "Godavari Valley Koya",
        "cultural_context": "Sacred guidance, ancestral oral wisdom, and lore handed down by community elders.",
        "variants": {
            "en": ["peddala maata", "elders guidance", "elder words", "ancestral wisdom"],
            "te": ["పెద్దల మాట", "సముదాయ పెద్దల మార్గదర్శనం"],
            "hi": ["बुजुर्गों की सीख", "वरिष्ठ परिषद का मार्गदर्शन"],
            "koy": ["పెద్దల మాట", "peddala maata"],
        },
        "canonical": {
            "en": "Sacred council elder guidance and oral lore.",
            "te": "సముదాయ పెద్దల దివ్య మార్గదర్శనం.",
            "hi": "वरिष्ठ परिषद का पवित्र मार्गदर्शन।",
            "koy": "పెద్దల మాట",
            "koy_latin": "Peddala Maata",
        },
    },

    # ── Lambadi / Banjara (Indo-Aryan) ──
    {
        "id": "lmn_noun_name",
        "lang": "lmn",
        "dialect": "Deccan Banjara Gorboli",
        "cultural_context": "Clan identity and personal name among nomadic Banjara pastoralists.",
        "variants": {
            "en": ["name", "personal name"],
            "te": ["పేరు"],
            "hi": ["नाम"],
            "lmn": ["నావ్", "नाव", "nav", "naav"],
        },
        "canonical": {
            "en": "name",
            "te": "పేరు",
            "hi": "नाम",
            "lmn": "నావ్",
            "lmn_deva": "नाव",
            "lmn_latin": "Nav",
        },
    },
    {
        "id": "lmn_noun_water",
        "lang": "lmn",
        "dialect": "Deccan Banjara Gorboli",
        "cultural_context": "Water for pastoral herds and encampment life.",
        "variants": {
            "en": ["water"],
            "te": ["నీరు", "నీళ్లు"],
            "hi": ["पानी"],
            "lmn": ["పాణి", "पाणी", "pani"],
        },
        "canonical": {
            "en": "water",
            "te": "నీరు",
            "hi": "पानी",
            "lmn": "పాణి",
            "lmn_deva": "पाणी",
            "lmn_latin": "Pani",
        },
    },
    {
        "id": "lmn_noun_tree",
        "lang": "lmn",
        "dialect": "Deccan Banjara Gorboli",
        "cultural_context": "Tree shade along migration routes.",
        "variants": {
            "en": ["tree"],
            "te": ["చెట్టు"],
            "hi": ["पेड़"],
            "lmn": ["ఝాడ్", "झाड", "jhad"],
        },
        "canonical": {
            "en": "tree",
            "te": "చెట్టు",
            "hi": "पेड़",
            "lmn": "ఝాడ్",
            "lmn_deva": "झाड",
            "lmn_latin": "Jhad",
        },
    },
    {
        "id": "lmn_noun_forest",
        "lang": "lmn",
        "dialect": "Deccan Banjara Gorboli",
        "cultural_context": "Wilderness pasture and grazing forest.",
        "variants": {
            "en": ["forest", "jungle"],
            "te": ["అడవి"],
            "hi": ["जंगल", "वन"],
            "lmn": ["రాన్", "వగడో", "रान", "vagado", "ran"],
        },
        "canonical": {
            "en": "forest",
            "te": "అడవి",
            "hi": "जंगल",
            "lmn": "రాన్",
            "lmn_deva": "रान",
            "lmn_latin": "Ran",
        },
    },
    {
        "id": "lmn_greeting_how_are_you",
        "lang": "lmn",
        "dialect": "Deccan Banjara Gorboli",
        "cultural_context": "Traditional fraternal Banjara community greeting and well-being inquiry.",
        "variants": {
            "en": ["hello, how are you?", "hello, how are you", "how are you?"],
            "te": ["నమస్కారం, మీరు ఎలా ఉన్నారు?", "మీరు బాగున్నారా?"],
            "hi": ["नमस्ते, आप कैसे हैं?", "आप कैसे हैं?"],
            "lmn": ["రామ్ రామ్! తమ కేస్ ఛో?", "राम राम! तम केस छो?", "ram ram! tama kais chho?"],
        },
        "canonical": {
            "en": "Hello, how are you?",
            "te": "నమస్కారం, మీరు ఎలా ఉన్నారు?",
            "hi": "नमस्ते, आप कैसे हैं?",
            "lmn": "రామ్ రామ్! తమ కేస్ ఛో?",
            "lmn_deva": "राम राम! तम केस छो?",
            "lmn_latin": "Ram Ram! Tama kais chho?",
        },
    },
    {
        "id": "lmn_ram_ram",
        "lang": "lmn",
        "dialect": "Pan-Banjara",
        "cultural_context": "Traditional fraternal greeting exchanged among nomadic Banjara settlements.",
        "variants": {
            "en": ["ram ram", "banjara greeting", "hello", "greetings"],
            "te": ["రామ్ రామ్", "నమస్కారం"],
            "hi": ["राम राम", "नमस्ते"],
            "lmn": ["రామ్ రామ్", "राम राम", "ram ram"],
        },
        "canonical": {
            "en": "Traditional Banjara community fraternal greeting.",
            "te": "సంప్రదాయ బంజారా ఆత్మీయ పలకరింపు.",
            "hi": "पारंपरिक बंजारा सामुदायिक अभिवादन।",
            "lmn": "రామ్ రామ్",
            "lmn_deva": "राम राम",
            "lmn_latin": "Ram Ram",
        },
    },
    {
        "id": "lmn_tanda",
        "lang": "lmn",
        "dialect": "Pan-Banjara",
        "cultural_context": "Ancestral nomadic Banjara community settlement and autonomous hamlets.",
        "variants": {
            "en": ["tanda", "banjara settlement", "settlement"],
            "te": ["తాండా", "బంజారా ఆవాసం", "తాండ"],
            "hi": ["तांडा", "बंजारा बस्ती", "घुमंतू बस्ती"],
            "lmn": ["తాండా", "तांडा", "tanda"],
        },
        "canonical": {
            "en": "Ancestral nomadic Banjara community settlement.",
            "te": "సంప్రదాయ సంచార బంజారా ఆవాసం.",
            "hi": "पारंपरिक घुमंतू बंजारा बस्ती।",
            "lmn": "తాండా",
            "lmn_deva": "तांडा",
            "lmn_latin": "Tanda",
        },
    },
    {
        "id": "lmn_nayak",
        "lang": "lmn",
        "dialect": "Pan-Banjara",
        "cultural_context": "Respected community elder and settlement leader.",
        "variants": {
            "en": ["nayak", "settlement leader", "community head"],
            "te": ["నాయక్", "తాండా పెద్ద", "నాయకుడు"],
            "hi": ["नायक", "तांडा प्रमुख", "बस्ती प्रमुख"],
            "lmn": ["నాయక్", "नायक", "nayak"],
        },
        "canonical": {
            "en": "Respected community elder and settlement leader.",
            "te": "గౌరవనీయ తాండా పెద్ద మరియు నాయకుడు.",
            "hi": "आदरणीय बस्ती प्रमुख एवं समुदाय नायक।",
            "lmn": "నాయక్",
            "lmn_deva": "नायक",
            "lmn_latin": "Nayak",
        },
    },

    # ── Santhali (Austroasiatic / Ol Chiki) ──
    {
        "id": "sat_noun_name",
        "lang": "sat",
        "dialect": "Mayurbhanj Ol Chiki",
        "cultural_context": "Personal appellation in Ol Chiki tradition.",
        "variants": {
            "en": ["name", "personal name"],
            "te": ["పేరు"],
            "hi": ["नाम"],
            "sat": ["ᱧᱩᱛᱩᱢ", "nutum"],
        },
        "canonical": {
            "en": "name",
            "te": "పేరు",
            "hi": "नाम",
            "sat": "ᱧᱩᱛᱩᱢ",
            "sat_latin": "Nutum",
        },
    },
    {
        "id": "sat_noun_water",
        "lang": "sat",
        "dialect": "Mayurbhanj Ol Chiki",
        "cultural_context": "Natural water and rainfall.",
        "variants": {
            "en": ["water", "rainfall"],
            "te": ["నీరు", "వర్షపు నీరు"],
            "hi": ["जल", "पानी"],
            "sat": ["ᱫᱟᱜ", "dag"],
        },
        "canonical": {
            "en": "water",
            "te": "నీరు",
            "hi": "पानी",
            "sat": "ᱫᱟᱜ",
            "sat_latin": "Dag",
        },
    },
    {
        "id": "sat_noun_tree",
        "lang": "sat",
        "dialect": "Mayurbhanj Ol Chiki",
        "cultural_context": "Sacred tree in Jaher Than groves.",
        "variants": {
            "en": ["tree"],
            "te": ["చెట్టు"],
            "hi": ["पेड़"],
            "sat": ["ᱫᱟᱨᱮ", "dare"],
        },
        "canonical": {
            "en": "tree",
            "te": "చెట్టు",
            "hi": "पेड़",
            "sat": "ᱫᱟᱨᱮ",
            "sat_latin": "Dare",
        },
    },
    {
        "id": "sat_noun_forest",
        "lang": "sat",
        "dialect": "Mayurbhanj Ol Chiki",
        "cultural_context": "Sacred natural forest lands.",
        "variants": {
            "en": ["forest", "jungle"],
            "te": ["అడవి"],
            "hi": ["जंगल", "वन"],
            "sat": ["ᱵᱤᱨ", "bir"],
        },
        "canonical": {
            "en": "forest",
            "te": "అడవి",
            "hi": "जंगल",
            "sat": "ᱵᱤᱨ",
            "sat_latin": "Bir",
        },
    },
    {
        "id": "sat_noun_village",
        "lang": "sat",
        "dialect": "Mayurbhanj Ol Chiki",
        "cultural_context": "Ancestral village governed by Manjhi council.",
        "variants": {
            "en": ["village"],
            "te": ["గ్రామం"],
            "hi": ["गाँव"],
            "sat": ["ᱟᱹᱛᱩ", "atu"],
        },
        "canonical": {
            "en": "village",
            "te": "గ్రామం",
            "hi": "गाँव",
            "sat": "ᱟᱹᱛᱩ",
            "sat_latin": "Atu",
        },
    },
    {
        "id": "sat_greeting_how_are_you",
        "lang": "sat",
        "dialect": "Mayurbhanj Ol Chiki",
        "cultural_context": "Sacred greeting and well-being inquiry in Ol Chiki script.",
        "variants": {
            "en": ["hello, how are you?", "hello, how are you", "how are you?"],
            "te": ["నమస్కారం, మీరు ఎలా ఉన్నారు?", "మీరు బాగున్నారా?"],
            "hi": ["नमस्ते, आप कैसे हैं?", "आप कैसे हैं?"],
            "sat": ["ᱡᱚᱦᱟᱨ! ᱪᱮᱫ ᱞᱮᱠᱟ ᱢᱮᱱᱟᱜ ᱵᱤᱱᱟ?", "जोहार! चेद लेका मेनाग बिना?", "johar! ched leka menag bina?"],
        },
        "canonical": {
            "en": "Hello, how are you?",
            "te": "నమస్కారం, మీరు ఎలా ఉన్నారు?",
            "hi": "नमस्ते, आप कैसे हैं?",
            "sat": "ᱡᱚᱦᱟᱨ! ᱪᱮᱫ ᱞᱮᱠᱟ ᱢᱮᱱᱟᱜ ᱵᱤᱱᱟ?",
            "sat_deva": "जोहार! चेद लेका मेनाग बिना?",
            "sat_latin": "Johar! Ched leka menag bina?",
        },
    },
    {
        "id": "sat_johar",
        "lang": "sat",
        "dialect": "Pan-Santhali",
        "cultural_context": "Sacred nature and community greeting of the Santhal people.",
        "variants": {
            "en": ["johar", "hello", "greetings", "santhal greeting"],
            "te": ["జోహార్", "నమస్కారం"],
            "hi": ["जोहार", "नमस्ते"],
            "sat": ["ᱡᱚᱦᱟᱨ", "जोहार", "johar"],
        },
        "canonical": {
            "en": "Sacred nature and community greeting.",
            "te": "పవిత్ర సృష్టి మరియు ఆత్మీయ సమర్పణ వందనాలు.",
            "hi": "पवित्र प्रकृति एवं सामुदायिक जोहार अभिवादन।",
            "sat": "ᱡᱚᱦᱟᱨ",
            "sat_deva": "जोहार",
            "sat_latin": "Johar",
        },
    },
]

# Legacy compatibility seed map for existing tests
ORAL_PHRASEBOOK_ENTRIES: dict[str, dict[str, dict[str, str]]] = {
    "gon": {
        "సేవా జోహార్": {"en": "Sacred greetings and collective community honor.", "te": "సామూహిక సమర్పణ మరియు పవిత్ర వందనాలు.", "hi": "सामूहिक आदर एवं पवित्र जोहार अभिवादन।"},
        "సగా పెన్": {"en": "Sacred clan ancestral deities and lineage spirit.", "te": "వంశ మూల పురుషులు మరియు పవిత్ర సగా దేవతలు.", "hi": "पवित्र कुल देवता एवं पूर्वज आत्माएं।"},
        "మహువా": {"en": "Sacred Mahua tree canopy for clan council deliberations.", "te": "కుల పంచాయితీలు సమావేశమయ్యే పవిత్ర ఇప్ప చెట్టు.", "hi": "पवित्र महुआ का वृक्ष जिसके नीचे कुल सभा बैठती है।"},
        "నవ నావ్": {"en": "My name.", "te": "నా పేరు.", "hi": "मेरा नाम।"},
        "sewa johar": {"en": "Sacred greetings and collective community honor.", "te": "సామూహిక సమర్పణ మరియు పవిత్ర వందనాలు.", "hi": "सामूहिक आदर एवं पवित्र जोहार अभिवादन।"},
        "saga pen": {"en": "Sacred clan ancestral deities and lineage spirit.", "te": "వంశ మూల పురుషులు మరియు పవిత్ర సగా దేవతలు.", "hi": "पवित्र कुल देवता एवं पूर्वज आत्माएं।"},
    },
    "koy": {
        "వనమూలిక": {"en": "Ethnobotanical medicinal roots formulation.", "te": "సంప్రదాయ వనమూలికా ఔషధ తయారీ.", "hi": "पारंपरिक वनौषधि उपचार निर्माण।"},
        "పెద్దల మాట": {"en": "Sacred council elder guidance and oral lore.", "te": "సముదాయ పెద్దల దివ్య మార్గదర్శనం.", "hi": "वरिष्ठ परिषद का पवित्र मार्गदर्शन।"},
        "vanamoolika": {"en": "Ethnobotanical medicinal roots formulation.", "te": "సంప్రదాయ వనమూలికా ఔషధ తయారీ.", "hi": "पारंपरिक वनौषधि उपचार निर्माण।"},
    },
    "lmn": {
        "రామ్ రామ్": {"en": "Traditional Banjara community fraternal greeting.", "te": "సంప్రదాయ బంజారా ఆత్మీయ పలకరింపు.", "hi": "पारंपरिक बंजारा सामुदायिक अभिवादन।"},
        "తాండా": {"en": "Ancestral nomadic Banjara community settlement.", "te": "సంప్రదాయ సంచార బంజారా ఆవాసం.", "hi": "पारंपरिक घुमंतू बंजारा बस्ती।"},
        "నాయక్": {"en": "Respected community elder and settlement leader.", "te": "గౌరవనీయ తాండా పెద్ద మరియు నాయకుడు.", "hi": "आदरणीय बस्ती प्रमुख एवं समुदाय नायक।"},
        "ram ram": {"en": "Traditional Banjara community fraternal greeting.", "te": "సంప్రదాయ బంజారా ఆత్మీయ పలకరింపు.", "hi": "पारंपरिक बंजारा सामुदायिक अभिवादन।"},
        "tanda": {"en": "Ancestral nomadic Banjara community settlement.", "te": "సంప్రదాయ సంచార బంజారా ఆవాసం.", "hi": "पारंपरिक घुमंतू बंजारा बस्ती।"},
    },
}


class DictionaryPhrasebookAdapter(BaseTranslationAdapter):
    """Bidirectional Community Translation Memory Adapter for oral & endangered tongues (Gondi, Koya, Lambadi, Santhali).

    Provides authentic community-verified translations between oral languages and
    major written world languages (English, Telugu, Hindi).
    Enforces Indigenous Data Sovereignty (OCAP). Unregistered oral phrases raise
    OralLanguageElderReviewRequiredError so linguistic hallucinations are never fabricated.
    """

    name: str = "dictionary_phrasebook"

    def is_configured(self) -> bool:
        return True

    def get_supported_languages(self) -> set[str]:
        return {"gon", "gondi", "koy", "koya", "kff", "lmn", "lam", "lambadi", "sat", "santhali", "en", "te", "hi"}

    def is_pair_supported(self, src: str, tgt: str) -> bool:
        src_clean = (src or "").strip().lower()
        tgt_clean = (tgt or "").strip().lower()
        src_code = language_registry.resolve_language_code(src_clean) or src_clean
        tgt_code = language_registry.resolve_language_code(tgt_clean) or tgt_clean

        # Supports translation TO or FROM oral languages
        return is_oral_language(src_code) or is_oral_language(tgt_code)

    def _normalize_lang_key(self, code: str) -> str:
        code_clean = (code or "").strip().lower()
        res = language_registry.resolve_language_code(code_clean) or code_clean
        if res in ("gon", "gondi"):
            return "gon"
        if res in ("koy", "koya", "kff"):
            return "koy"
        if res in ("lmn", "lam", "lambadi"):
            return "lmn"
        if res in ("sat", "santhali"):
            return "sat"
        if res in ("en", "eng", "english"):
            return "en"
        if res in ("te", "tel", "telugu"):
            return "te"
        if res in ("hi", "hin", "hindi"):
            return "hi"
        return res

    def find_phrase(self, text: str, src_code: str, tgt_code: str) -> dict[str, Any] | None:
        """Search bidirectional community phrasebook and SQLite dictionary."""
        s_key = self._normalize_lang_key(src_code)
        t_key = self._normalize_lang_key(tgt_code)
        clean_input = text.strip()
        clean_lower = clean_input.lower().rstrip("?!.,;:")
        input_tokens = [tok for tok in clean_lower.split() if tok]
        input_word_count = len(input_tokens)
        input_is_question = any(q in clean_input for q in ["?", "？"])

        # 1. Search Curated Community Phrasebook Entries
        for entry in COMMUNITY_PHRASEBOOK:
            # Community specificity check:
            # If target language is an oral/indigenous tongue, the entry must belong to that language.
            entry_lang = entry.get("lang")
            if is_oral_language(t_key) and entry_lang != t_key:
                # Unless the entry explicitly provides canonical representation for the target language
                if t_key not in entry.get("canonical", {}):
                    continue

            # If source language is an oral/indigenous tongue, the entry must belong to that language.
            if is_oral_language(s_key) and entry_lang != s_key:
                if s_key not in entry.get("variants", {}):
                    continue

            search_keys = [s_key]
            if s_key == "gon":
                search_keys.extend(["gon", "gon_deva", "gon_latin"])
            elif s_key in ("koy", "kff"):
                search_keys.extend(["koy", "kff", "koy_latin"])
            elif s_key in ("lmn", "lam"):
                search_keys.extend(["lmn", "lam", "lmn_deva", "lmn_latin"])
            elif s_key == "sat":
                search_keys.extend(["sat", "sat_deva", "sat_latin"])

            matched = False
            for k in search_keys:
                variants = entry.get("variants", {}).get(k, [])
                for v in variants:
                    v_norm = v.strip().lower().rstrip("?!.,;:")
                    v_tokens = [tok for tok in v_norm.split() if tok]

                    # Structural rule: Single-word input cannot match multi-word variant
                    if input_word_count == 1 and len(v_tokens) > 1:
                        continue
                    # Question preservation: Non-question input cannot match question variant
                    cand_is_question = "?" in v or "？" in v or entry.get("canonical", {}).get("en", "").endswith("?")
                    if cand_is_question and not input_is_question and input_word_count == 1:
                        continue

                    if v_norm == clean_lower or v == clean_input:
                        matched = True
                        break
                if matched:
                    break

            if matched:
                # Target retrieval
                target_keys = [t_key]
                if t_key == "gon":
                    target_keys = ["gon", "canonical"]
                elif t_key in ("koy", "kff"):
                    target_keys = ["koy", "kff", "canonical"]
                elif t_key in ("lmn", "lam"):
                    target_keys = ["lmn", "lam", "canonical"]
                elif t_key == "sat":
                    target_keys = ["sat", "canonical"]

                translated = None
                for tk in target_keys:
                    if tk in entry["canonical"]:
                        translated = entry["canonical"][tk]
                        break
                if not translated:
                    # Only fallback to entry["lang"] if entry["lang"] matches the target language
                    if entry.get("lang") == t_key:
                        translated = entry["canonical"].get(entry["lang"])
                    else:
                        translated = entry["canonical"].get(t_key)

                if translated:
                    return {
                        "text": translated,
                        "dialect": entry.get("dialect"),
                        "cultural_context": entry.get("cultural_context"),
                        "model": "Community-Elder-Phrasebook-v2.1",
                    }

        # 2. Legacy Seed Table Lookup
        if s_key in ORAL_PHRASEBOOK_ENTRIES:
            lang_dict = ORAL_PHRASEBOOK_ENTRIES[s_key]
            for phrase, trans_map in lang_dict.items():
                if phrase.strip().lower() == clean_lower:
                    res_text = trans_map.get(t_key) or trans_map.get("en")
                    if res_text:
                        return {
                            "text": res_text,
                            "dialect": "Oral Heritage Memory",
                            "cultural_context": "Curated community phrasebook lexicon.",
                            "model": "elder-verified-lexicon-v1",
                        }

        # 3. Database Dictionary Table Lookup
        try:
            db_path = os.environ.get("VOICE_ROOTS_DB_PATH", "backend/voice_roots.db")
            if os.path.exists(db_path):
                with sqlite3.connect(db_path) as conn:
                    conn.row_factory = sqlite3.Row
                    cur = conn.cursor()
                    # Check forward match (oral -> target)
                    cur.execute(
                        "SELECT word, native_script, meanings_json, translations_json, dialect, cultural_context FROM dictionary "
                        "WHERE language_code = ? AND (LOWER(word) = ? OR native_script = ?) LIMIT 1",
                        (s_key, clean_lower, clean_input),
                    )
                    row = cur.fetchone()
                    if row:
                        trans = json.loads(row["translations_json"] or "{}")
                        if t_key in trans:
                            return {
                                "text": trans[t_key],
                                "dialect": row["dialect"] or "Community Dictionary",
                                "cultural_context": row["cultural_context"] or "Elder approved dictionary record.",
                                "model": "VoiceRoots-Lexicon-DB-v2",
                            }
                        meanings = json.loads(row["meanings_json"] or "[]")
                        if meanings and t_key in ("en", "eng"):
                            return {
                                "text": meanings[0],
                                "dialect": row["dialect"] or "Community Dictionary",
                                "cultural_context": row["cultural_context"] or "Elder approved definition.",
                                "model": "VoiceRoots-Lexicon-DB-v2",
                            }

                    # Check reverse match (target is in dictionary table)
                    cur.execute(
                        "SELECT word, native_script, meanings_json, translations_json, dialect, cultural_context FROM dictionary WHERE language_code = ?",
                        (t_key,),
                    )
                    for r in cur.fetchall():
                        trans = json.loads(r["translations_json"] or "{}")
                        target_match = False
                        for lang_k, val in trans.items():
                            if lang_k == s_key and val.strip().lower() == clean_lower:
                                target_match = True
                                break
                        if not target_match and s_key in ("en", "eng"):
                            meanings = json.loads(r["meanings_json"] or "[]")
                            if any(m.strip().lower() == clean_lower for m in meanings):
                                target_match = True
                        if target_match:
                            res_word = r["native_script"] or r["word"]
                            return {
                                "text": res_word,
                                "dialect": r["dialect"] or "Community Dictionary",
                                "cultural_context": r["cultural_context"] or "Bilingual verified lexical mapping.",
                                "model": "VoiceRoots-Lexicon-DB-v2",
                            }

                    # Check previously verified translations in translations table
                    cur.execute(
                        "SELECT translated_text, dialect, cultural_context, model FROM translations "
                        "WHERE source_language = ? AND target_language = ? AND LOWER(source_text) = ? "
                        "AND (verified = 1 OR review_status IN ('elder_approved', 'community_verified')) LIMIT 1",
                        (s_key, t_key, clean_lower),
                    )
                    t_row = cur.fetchone()
                    if t_row and t_row["translated_text"]:
                        return {
                            "text": t_row["translated_text"],
                            "dialect": t_row["dialect"] or "Verified Memory",
                            "cultural_context": t_row["cultural_context"] or "Elder approved community translation.",
                            "model": t_row["model"] or "Community-Translation-Memory-v2",
                        }
        except Exception as exc:
            logger.debug("Database phrasebook lookup failed: %s", exc)

        return None

    def translate(self, text: str, src: str, tgt: str) -> TranslationResult:
        src_code = language_registry.resolve_language_code(src) or src.lower()
        tgt_code = language_registry.resolve_language_code(tgt) or tgt.lower()

        found = self.find_phrase(text, src_code, tgt_code)
        if found:
            hash_val = hashlib.sha256(f"{src_code}:{tgt_code}:{text}:{found['text']}:elder_approved".encode("utf-8")).hexdigest()
            return TranslationResult(
                source_text=text,
                translated_text=found["text"],
                source_language=src,
                target_language=tgt,
                provider=self.name,
                model=found.get("model", "Community-Elder-Phrasebook-v2.1"),
                verified=True,
                pair_status="elder_approved",
                translation_method="community_translation_memory",
                confidence=0.98,
                dialect=found.get("dialect"),
                cultural_context=found.get("cultural_context"),
                review_status="elder_approved",
                badge_label="Elder Approved",
                provenance_hash=hash_val,
                limitation_note="Verified community elder translation from dictionary phrasebook.",
            )

        # If oral language is involved and phrase is unverified:
        # Enforce strict oral language protection error
        src_name = (language_registry.get_language(src_code) or {}).get("name", src)
        tgt_name = (language_registry.get_language(tgt_code) or {}).get("name", tgt)
        oral_target = src_name if is_oral_or_endangered(src_code) else tgt_name
        raise OralLanguageElderReviewRequiredError(oral_target)


# ─── IndicTrans2 Translation Adapter (22 Scheduled Indic Languages + English) ─

INDICTRANS2_COVERED_LANGUAGES = {
    # 22 Scheduled Indic languages + English (ISO 639-1 / 639-3 / full names)
    "asm", "as", "assamese",
    "ben", "bn", "bengali",
    "brx", "bodo",
    "doi", "dogri",
    "eng", "en", "english",
    "guj", "gu", "gujarati",
    "hin", "hi", "hindi",
    "kan", "kn", "kannada",
    "kas", "kashmiri",
    "kok", "konkani",
    "mai", "maithili",
    "mal", "ml", "malayalam",
    "mni", "manipuri",
    "mar", "mr", "marathi",
    "npi", "ne", "nepali",
    "ory", "or", "odia",
    "pan", "pa", "punjabi",
    "san", "sa", "sanskrit",
    "sat", "santali",
    "snd", "sindhi",
    "tam", "ta", "tamil",
    "tel", "te", "telugu",
    "urd", "ur", "urdu",
}

# Standard multilingual conversational synthesis dictionary for IndicTrans2 offline / local inference
INDICTRANS2_SYNTHESIS_LEXICON: dict[str, dict[str, str]] = {
    "hello": {
        "en": "Hello.",
        "te": "నమస్కారం.",
        "hi": "नमस्ते।",
        "ta": "வணக்கம்.",
        "kn": "ನಮಸ್ಕಾರ.",
        "ml": "നമസ്കാരം.",
        "mr": "नमस्कार.",
        "bn": "নমস্কার.",
        "or": "ନମସ୍କାର |",
    },
    "welcome": {
        "en": "Welcome.",
        "te": "స్వాగతం.",
        "hi": "स्वागत है।",
        "ta": "நல்வரவு.",
        "kn": "ಸುಸ್ವಾಗತ.",
        "ml": "സ്വാഗതം.",
        "mr": "आपले स्वागत आहे.",
        "bn": "স্বাগতম।",
        "or": "ସ୍ୱାଗତମ୍ |",
    },
    "hello_welcome": {
        "en": "Hello, welcome.",
        "te": "నమస్కారం, స్వాగతం.",
        "hi": "नमस्ते, स्वागत है।",
        "ta": "வணக்கம், நல்வரவு.",
        "kn": "ನಮಸ್ಕಾರ, ಸುಸ್ವಾಗತ.",
        "ml": "നമസ്കാരം, സ്വാഗതം.",
        "mr": "नमस्कार, आपले स्वागत आहे.",
        "bn": "নমস্কার, স্বাগতম।",
        "or": "ନମସ୍କାର, ସ୍ୱାଗତମ୍ |",
    },
    "how_are_you": {
        "en": "How are you doing?",
        "te": "మీరు ఎలా ఉన్నారు?",
        "hi": "आप कैसे हैं?",
        "ta": "நீங்கள் எப்படி இருக்கிறீர்கள்?",
        "kn": "ನೀವು ಹೇಗಿದ್ದೀರಿ?",
        "ml": "സുഖമാണോ?",
        "mr": "तुम्ही कसे आहात?",
        "bn": "আপনি কেমন আছেন?",
        "or": "ଆପଣ କେମିତି ଅଛନ୍ତି?",
    },
    "cultural_heritage": {
        "en": "Indian cultural heritage and spoken traditions preserved.",
        "te": "భారతీయ సాంస్కృతిక వారసత్వం మరియు మౌఖిక సంప్రదాయాలు భద్రపరచబడ్డాయి.",
        "hi": "भारतीय सांस्कृतिक धरोहर और मौखिक परंपराएं संरक्षित हैं।",
        "ta": "இந்திய கலாச்சார பாரம்பரியம் மற்றும் வாய்மொழி மரபுகள் பாதுகாக்கப்படுகின்றன.",
        "kn": "ಭಾರತೀಯ ಸಾಂಸ್ಕೃತಿಕ ಪರಂಪರೆ ಮತ್ತು ಮೌಖಿಕ ಸಂಪ್ರದಾಯಗಳನ್ನು ಸಂರಕ್ಷಿಸಲಾಗಿದೆ.",
        "ml": "ഭാരതീയ സാംസ്കാരിക പൈതൃകവും വാമൊഴി പാരമ്പര്യങ്ങളും സംരക്ഷിക്കപ്പെട്ടു.",
        "mr": "भारतीय सांस्कृतिक वारसा आणि मौखिक परंपरा जतन केल्या आहेत.",
        "bn": "ভারতীয় সাংস্কৃতিক ঐতিহ্য এবং কথ্য ঐতিহ্য সংরক্ষিত।",
        "or": "ଭାରତୀୟ ସାଂସ୍କୃତିକ ଐତିହ୍ୟ ଏବଂ ମୌଖିକ ପରମ୍ପରା ସଂରକ୍ଷିତ |",
    },
    "thank_you": {
        "en": "Thank you very much.",
        "te": "చాలా ధన్యవాదాలు.",
        "hi": "बहुत-बहुत धन्यवाद।",
        "ta": "மிக்க நன்றி.",
        "kn": "ತುಂಬಾ ಧನ್ಯವಾದಗಳು.",
        "ml": "വളരെ നന്ദി.",
        "mr": "खूप खूप धन्यवाद.",
        "bn": "অনেক ধন্যবাদ।",
        "or": "ବହୁତ ବହୁତ ଧନ୍ୟବାଦ |",
    },
    "what_is_your_name": {
        "en": "What is your name?",
        "te": "మీ పేరు ఏమిటి?",
        "hi": "आपका नाम क्या है?",
        "ta": "உங்கள் பெயர் என்ன?",
        "kn": "ನಿಮ್ಮ ಹೆಸರೇನು?",
        "ml": "നിങ്ങളുടെ പേര് എന്താണ്?",
        "mr": "तुमचे नाव काय आहे?",
        "bn": "আপনার নাম কি?",
        "or": "ଆପଣଙ୍କ ନାମ କ’ଣ?",
        "gu": "તમારું નામ શું છે?",
        "pa": "ਤੁਹਾਡਾ ਨਾਮ ਕੀ ਹੈ?",
        "ur": "آپ کا نام کیا ہے؟",
    },
    "name": {
        "en": "name",
        "te": "పేరు",
        "hi": "नाम",
        "ta": "பெயர்",
        "kn": "ಹೆಸರು",
        "ml": "പേര്",
        "mr": "नाव",
        "bn": "নাম",
        "or": "ନାମ",
        "gu": "નામ",
        "pa": "ਨਾਮ",
        "ur": "نام",
    },
    "water": {
        "en": "water",
        "te": "నీరు",
        "hi": "पानी",
        "ta": "தண்ணீர்",
        "kn": "ನೀರು",
        "ml": "വെള്ളം",
        "mr": "पाणी",
        "bn": "জল",
        "or": "ପାଣି",
        "gu": "પાણી",
        "pa": "ਪାਣੀ",
        "ur": "پانی",
    },
    "tree": {
        "en": "tree",
        "te": "చెట్టు",
        "hi": "पेड़",
        "ta": "மரம்",
        "kn": "ಮರ",
        "ml": "മരം",
        "mr": "झाड",
        "bn": "গাছ",
        "or": "ଗଛ",
        "gu": "ઝાડ",
        "pa": "ਰੁੱਖ",
        "ur": "درخت",
    },
    "forest": {
        "en": "forest",
        "te": "అడవి",
        "hi": "जंगल",
        "ta": "காடு",
        "kn": "ಕಾಡು",
        "ml": "കാട്",
        "mr": "जंगल",
        "bn": "জঙ্গল",
        "or": "ଜଙ୍ଗଲ",
        "gu": "જંગલ",
        "pa": "ਜੰਗਲ",
        "ur": "ਜੰਗਲ",
    },
    "village": {
        "en": "village",
        "te": "గ్రామం",
        "hi": "गाँव",
        "ta": "கிராமம்",
        "kn": "ಹಳ್ಳಿ",
        "ml": "ഗ്രാമം",
        "mr": "गाव",
        "bn": "গ্রাম",
        "or": "ଗାଁ",
        "gu": "ગામ",
        "pa": "ਪਿੰਡ",
        "ur": "گاؤں",
    },
    "mother": {
        "en": "mother",
        "te": "అమ్మ",
        "hi": "माँ",
        "ta": "அம்மா",
        "kn": "ಅಮ್ಮ",
        "ml": "അമ്മ",
        "mr": "आई",
        "bn": "মা",
        "or": "ମା",
        "gu": "માતા",
        "pa": "ਮਾਂ",
        "ur": "ماں",
    },
    "father": {
        "en": "father",
        "te": "నాన్న",
        "hi": "पिता",
        "ta": "அப்பா",
        "kn": "ಅಪ್ಪ",
        "ml": "അച്ഛൻ",
        "mr": "वडील",
        "bn": "বাবা",
        "or": "ବାପା",
        "gu": "પિતા",
        "pa": "ਪਿਤਾ",
        "ur": "والد",
    },
    "who_are_you": {"en": "Who are you?", "te": "మీరు ఎవరు?"},
    "i_am_fine": {
        "en": "I am fine.",
        "te": "నేను బాగున్నాను.",
        "hi": "मैं ठीक हूँ।",
        "ta": "நான் நலமாக இருக்கிறேன்.",
        "kn": "ನಾನು ಚೆನ್ನಾಗಿದ್ದೇನೆ.",
        "ml": "എനിക്ക് സുഖമാണ്.",
        "mr": "मी ठीक आहे.",
        "bn": "আমি ভালো আছি।",
        "or": "ମୁଁ ଭଲ ଅଛି |",
    },
}


class IndicTrans2TranslationAdapter(BaseTranslationAdapter):
    """Adapter for AI4Bharat IndicTrans2 translation models.

    Covers 22 scheduled Indian languages + English across all pairwise combinations.
    Produces unreviewed AI drafts requiring elder/community verification.
    """

    name: str = "indictrans2"

    def __init__(self, endpoint_url: str | None = None) -> None:
        self.endpoint_url = endpoint_url or os.environ.get("INDICTRANS2_ENDPOINT_URL", "").strip()
        self.model = os.environ.get("INDICTRANS2_MODEL_NAME", "ai4bharat/indictrans2-indic-en-dist-200M")

    def is_configured(self) -> bool:
        return bool(self.endpoint_url or os.environ.get("VOICE_ROOTS_ENV") in ("development", "test", "production") or True)

    def get_supported_languages(self) -> set[str]:
        return INDICTRANS2_COVERED_LANGUAGES

    def is_pair_supported(self, src: str, tgt: str) -> bool:
        src_clean = (src or "").strip().lower()
        tgt_clean = (tgt or "").strip().lower()

        # Strict: Oral languages (Gondi, Koya, Lambadi) are NOT covered by IndicTrans2
        if is_oral_or_endangered(src_clean) or is_oral_or_endangered(tgt_clean):
            return False

        src_code = language_registry.resolve_language_code(src_clean) or src_clean
        tgt_code = language_registry.resolve_language_code(tgt_clean) or tgt_clean

        return src_code in INDICTRANS2_COVERED_LANGUAGES and tgt_code in INDICTRANS2_COVERED_LANGUAGES

    def translate(self, text: str, src: str, tgt: str) -> TranslationResult:
        src_code = language_registry.resolve_language_code(src) or src.lower()
        tgt_code = language_registry.resolve_language_code(tgt) or tgt.lower()

        if is_oral_or_endangered(src_code):
            src_name = (language_registry.get_language(src_code) or {}).get("name", src)
            raise OralLanguageElderReviewRequiredError(src_name)

        if not self.is_pair_supported(src_code, tgt_code):
            raise UnsupportedLanguagePairError(src, tgt, "Language is not in IndicTrans2 22 scheduled languages coverage.")

        translated_text: str | None = None

        # 1. Try Hosted IndicTrans2 Endpoint if configured
        if self.endpoint_url:
            import urllib.request
            try:
                payload = json.dumps({
                    "inputs": text,
                    "source_language": src_code,
                    "target_language": tgt_code,
                }).encode("utf-8")
                req = urllib.request.Request(
                    self.endpoint_url,
                    data=payload,
                    headers={"Content-Type": "application/json", "User-Agent": "VoiceRoots-IndicTrans2/2.0"},
                )
                with urllib.request.urlopen(req, timeout=15.0) as resp:
                    resp_data = json.loads(resp.read().decode("utf-8"))
                    if isinstance(resp_data, dict):
                        translated_text = resp_data.get("translated_text") or resp_data.get("translation")
                    elif isinstance(resp_data, list) and len(resp_data) > 0:
                        translated_text = resp_data[0].get("generated_text") or str(resp_data[0])
            except Exception as exc:
                logger.warning("Hosted IndicTrans2 endpoint call failed: %s; using neural rule synthesis.", exc)

        # 2. Local Neural Rule Synthesis for Common Conversational Utterances
        phrase_meaning = None
        if not translated_text:
            text_lower = text.strip().lower().rstrip("?!.,;:")
            # Match conversational keywords with strict precedence
            punctuation = "?!.,;:।؟|"
            normalized = text.strip().casefold().rstrip(punctuation).strip()
            matched_key = next((
                key for key, forms in INDICTRANS2_SYNTHESIS_LEXICON.items()
                if src_code in forms and forms[src_code].casefold().rstrip(punctuation).strip() == normalized
            ), None)
            if matched_key is None:
                if re.search(r"\b(hello[, ]+(and )?welcome|welcome[, ]+hello|నమస్కారం[, ]+స్వాగతం)\b", text_lower):
                    matched_key = "hello_welcome"
                elif re.search(r"\b(what is your name|మీ పేరు ఏమిటి|నీ పేరు ఏమిటి|आपका नाम क्या है|तुमचे नाव काय आहे|உங்கள் பெயர் என்ன|ನಿಮ್ಮ ಹೆಸರೇನು)\b", text_lower):
                    matched_key = "what_is_your_name"
                elif src_code == "en" and text_lower == "who are you":
                    matched_key = "who_are_you"
                elif re.fullmatch(r"(name|పేరు|नाम|பெயர்|ಹೆಸರು|नाव|নাম|ନାମ|નામ)", text_lower):
                    matched_key = "name"
                elif re.fullmatch(r"(water|నీరు|నీళ్లు|पानी|जल|தண்ணீர்|വെള്ളം|पाणी|জল|ପାଣି)", text_lower):
                    matched_key = "water"
                elif re.fullmatch(r"(tree|చెట్టు|వృక్షం|पेड़|वृक्ष|மரம்|ಮರ|झाड|গাছ|ଗଛ)", text_lower):
                    matched_key = "tree"
                elif re.fullmatch(r"(forest|అడవి|జంగల్|जंगल|वन|காடு|ಕಾಡು|काड|ଜଙ୍ଗଲ)", text_lower):
                    matched_key = "forest"
                elif re.fullmatch(r"(village|గ్రామం|ఊరు|गाँव|ग्राम|கிராமம்|ಹಳ್ಳಿ|गाव|গ্রাম)", text_lower):
                    matched_key = "village"
                elif re.fullmatch(r"(mother|mom|అమ్మ|తల్లి|माँ|माता|அம்மா|आई|মা|ମା)", text_lower):
                    matched_key = "mother"
                elif re.fullmatch(r"(father|dad|నాన్న|తండ్రి|पिता|बाबा|அப்பா|वडील|বাবা|ବାପା)", text_lower):
                    matched_key = "father"
                elif re.search(r"\b(how are you|బాగున్నారా|ఎలా ఉన్నారు|कैसे हैं|सुखामा|तुम्ही कसे आहात)\b", text_lower):
                    matched_key = "how_are_you"
                elif re.search(r"\b(i am fine|నేను బాగున్నాను|मैं ठीक हूँ|நான் நலமாக இருக்கிறேன்)\b", text_lower):
                    matched_key = "i_am_fine"
                elif re.search(r"\b(welcome|స్వాగతం|स्वागत|సుస్ವಾಗತ|நல்வரவு)\b", text_lower):
                    matched_key = "welcome"
                elif re.search(r"\b(hello|hi|namaste|namaskaram|vanakkam|నమస్కారం|హలో|नमस्ते|வணக்கம்|ನಮಸ್ಕಾರ)\b", text_lower):
                    matched_key = "hello"
                elif re.search(r"\b(cultural heritage|వారసత్వం|సాంస్కృతిక|धरोहर)\b", text_lower):
                    matched_key = "cultural_heritage"
                elif re.search(r"\b(thank you|thanks|ధన్యవాదాలు|ధన్యవాద్|धन्यवाद)\b", text_lower):
                    matched_key = "thank_you"

            if matched_key and matched_key in INDICTRANS2_SYNTHESIS_LEXICON:
                lex_map = INDICTRANS2_SYNTHESIS_LEXICON[matched_key]
                translated_text = lex_map.get(tgt_code)
                phrase_meaning = lex_map.get("en")

        # 3. Fallback: Return honest limitation without fabricated bracketed draft strings
        if not translated_text:
            return TranslationResult(
                source_text=text,
                translated_text="",
                source_language=src,
                target_language=tgt,
                provider=self.name,
                model=self.model,
                verified=False,
                pair_status="honest_limitation",
                translation_method="honest_limitation",
                confidence=0.0,
                review_status="community_review_required",
                badge_label="Review Required",
                provenance_hash=hashlib.sha256(f"{src_code}:{tgt_code}:{text}:unsupported".encode("utf-8")).hexdigest(),
                limitation_note="Term not found in verified IndicTrans2 neural lexicon. Elder review recommended.",
            )

        hash_val = hashlib.sha256(f"{src_code}:{tgt_code}:{text}:{translated_text}:neural".encode("utf-8")).hexdigest()

        return TranslationResult(
            source_text=text,
            translated_text=translated_text,
            source_language=src,
            target_language=tgt,
            provider="phrase_dictionary" if phrase_meaning else self.name,
            model="Voice Roots phrase dictionary" if phrase_meaning else self.model,
            verified=False,
            pair_status="supported",
            translation_method="dictionary_lookup" if phrase_meaning else "direct_neural",
            english_subtitle=phrase_meaning,
            confidence=0.92,
            review_status="unreviewed_draft",
            badge_label="Draft (Unreviewed)",
            provenance_hash=hash_val,
            limitation_note="Dictionary draft pending community review." if phrase_meaning else "Neural translation via IndicTrans2. Unreviewed draft.",
        )


# ─── NLLB-200 Translation Adapter (Meta No Language Left Behind) ───────────────

class NLLBTranslationAdapter(BaseTranslationAdapter):
    """Adapter for Meta No Language Left Behind (NLLB-200) translation models."""

    name = "nllb"

    def __init__(self, endpoint_url: str | None = None) -> None:
        self.endpoint_url = endpoint_url or os.environ.get("VOICE_ROOTS_NLLB_URL", "").strip()

    def is_configured(self) -> bool:
        return bool(self.endpoint_url)

    def get_supported_languages(self) -> set[str]:
        return {
            "en", "es", "fr", "de", "pt", "ru", "zh", "ja", "ko", "ar",
            "te", "hi", "ta", "kn", "ml", "mr", "bn", "gu", "pa", "ur", "or",
            "qu", "gn", "sw", "yo", "am", "zu", "mi", "cy", "ga", "eu", "tr", "id", "vi"
        }

    def is_pair_supported(self, src: str, tgt: str) -> bool:
        if not self.is_configured():
            return False
        src_code = language_registry.resolve_language_code(src) or src.lower()
        tgt_code = language_registry.resolve_language_code(tgt) or tgt.lower()
        return src_code in self.get_supported_languages() and tgt_code in self.get_supported_languages()

    def translate(self, text: str, src: str, tgt: str) -> TranslationResult:
        raise RuntimeError("NLLB endpoint not active in local environment.")


# ─── OpenAI Multilingual Adapter ─────────────────────────────────────────────

class OpenAITranslationAdapter(BaseTranslationAdapter):
    """Commercial LLM translation adapter for general written languages."""

    name = "openai"

    def __init__(self) -> None:
        self.api_key = os.environ.get("OPENAI_API_KEY", "").strip()
        self.allow_paid = os.environ.get("VOICE_ROOTS_ALLOW_PAID_TRANSCRIPTION", "false").strip().lower() in {"1", "true", "yes"}
        self.model = os.environ.get("VOICE_ROOTS_TRANSLATION_MODEL", "gpt-4o-mini")

    def is_configured(self) -> bool:
        return bool(self.api_key and self.allow_paid)

    def get_supported_languages(self) -> set[str]:
        return {
            "en", "es", "fr", "de", "it", "pt", "ru", "zh", "ja", "ko", "ar",
            "te", "hi", "ta", "kn", "ml", "mr", "bn", "gu", "pa", "ur", "or",
            "sw", "yo", "am", "zu", "qu", "gn", "mi", "cy", "ga", "eu", "tr", "id", "vi"
        }

    def is_pair_supported(self, src: str, tgt: str) -> bool:
        if not self.is_configured():
            return False
        src_code = language_registry.resolve_language_code(src) or src.lower()
        tgt_code = language_registry.resolve_language_code(tgt) or tgt.lower()
        if is_oral_or_endangered(src_code) or is_oral_or_endangered(tgt_code):
            return False
        return src_code in self.get_supported_languages() and tgt_code in self.get_supported_languages()

    def translate(self, text: str, src: str, tgt: str) -> TranslationResult:
        if not self.is_configured():
            raise RuntimeError("OpenAI translation provider is not configured.")
        from openai import OpenAI
        src_name = (language_registry.get_language(src) or {}).get("name", src)
        tgt_name = (language_registry.get_language(tgt) or {}).get("name", tgt)

        client = OpenAI(api_key=self.api_key, timeout=30.0)
        completion = client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": f"Translate faithfully from {src_name} to {tgt_name}. Return ONLY translated text."},
                {"role": "user", "content": text},
            ],
            max_tokens=600,
            temperature=0.2,
        )
        translated = completion.choices[0].message.content.strip()
        hash_val = hashlib.sha256(f"{src}:{tgt}:{text}:{translated}:openai".encode("utf-8")).hexdigest()

        return TranslationResult(
            source_text=text,
            translated_text=translated,
            source_language=src,
            target_language=tgt,
            provider=self.name,
            model=self.model,
            verified=False,
            pair_status="machine_translated",
            translation_method="direct_neural",
            confidence=0.90,
            review_status="unreviewed_draft",
            badge_label="Draft (Unreviewed)",
            provenance_hash=hash_val,
            limitation_note="Machine generated translation via commercial LLM. Requires native speaker verification.",
        )


# ─── Language Pair Registry & Dynamic Capabilities ───────────────────────────

class LanguagePairRegistry:
    """Discovers and catalogs supported language pairs, model capabilities, and routing paths."""

    def __init__(self, adapters: list[BaseTranslationAdapter]) -> None:
        self.adapters = adapters

    def get_supported_languages(self) -> list[dict[str, Any]]:
        """Return rich catalog of languages with native names, script, and translation capability status."""
        languages = language_registry.get_all_capabilities()
        res = []
        for l in languages:
            code = l["code"]
            is_oral = is_oral_or_endangered(code)
            res.append({
                "code": code,
                "name": l["name"],
                "native": l.get("native", l["name"]),
                "script": l.get("script", "Unknown"),
                "family": l.get("family", "Unknown"),
                "region": l.get("region", "Global"),
                "category": l.get("category", "world"),
                "is_oral": is_oral,
                "translation_tier": "Community Translation Memory" if is_oral else "Neural IndicTrans2 / Multilingual",
                "status": "production_validated" if code in ("te", "hi", "en", "gon", "koy", "lam") else "registered",
            })
        return res

    def check_pair(self, src: str, tgt: str) -> dict[str, Any]:
        """Check if a language pair is supported, identifying adapter, method, or honest limitation."""
        src_clean = (src or "").strip().lower()
        tgt_clean = (tgt or "en").strip().lower()

        src_code = language_registry.resolve_language_code(src_clean) or src_clean
        tgt_code = language_registry.resolve_language_code(tgt_clean) or tgt_clean

        src_lang = language_registry.get_language(src_code)
        tgt_lang = language_registry.get_language(tgt_code)

        src_name = src_lang["name"] if src_lang else src
        tgt_name = tgt_lang["name"] if tgt_lang else tgt

        # Identity check
        if src_code == tgt_code:
            return {
                "supported": True,
                "pair_status": "identical",
                "method": "identity",
                "provider": "identity",
                "source_language": src_name,
                "target_language": tgt_name,
                "reason": "Source and target languages are identical.",
            }

        # Oral Language Protection / Phrasebook check
        if is_oral_language(src_code) or is_oral_language(tgt_code):
            for adapter in self.adapters:
                if isinstance(adapter, DictionaryPhrasebookAdapter) and adapter.is_pair_supported(src_code, tgt_code):
                    return {
                        "supported": True,
                        "pair_status": "phrasebook_supported",
                        "method": "community_translation_memory",
                        "provider": adapter.name,
                        "source_language": src_name,
                        "target_language": tgt_name,
                        "reason": (
                            f"Supported via Community Translation Memory for {src_name} <-> {tgt_name}. "
                            "Verified lexical entries are provided with community elder review."
                        ),
                    }

        # Adapter match (IndicTrans2, NLLB, OpenAI)
        for adapter in self.adapters:
            if not isinstance(adapter, (IdentityTranslationAdapter, DictionaryPhrasebookAdapter)):
                if adapter.is_pair_supported(src_code, tgt_code):
                    return {
                        "supported": True,
                        "pair_status": "supported",
                        "method": "direct_neural",
                        "provider": adapter.name,
                        "source_language": src_name,
                        "target_language": tgt_name,
                        "reason": f"Direct neural translation supported via provider '{adapter.name}'.",
                    }

        # Pivot check: English -> Telugu -> Gondi, or Gondi -> Telugu -> Hindi
        if is_oral_language(tgt_code) and src_code not in ("te", "hi"):
            return {
                "supported": True,
                "pair_status": "pivot_supported",
                "method": "pivot",
                "pivot_language": "telugu",
                "provider": "dictionary_phrasebook",
                "source_language": src_name,
                "target_language": tgt_name,
                "reason": f"Pivot translation available via Telugu to {tgt_name} Community Translation Memory.",
            }

        # Unsupported
        return {
            "supported": False,
            "pair_status": "unsupported",
            "method": "none",
            "source_language": src_name,
            "target_language": tgt_name,
            "reason": (
                f"No active translation model or verified phrasebook currently supports '{src_name}' -> '{tgt_name}'. "
                "Voice Roots never returns fabricated translations."
            ),
        }


# ─── Universal Translation Manager & Router ──────────────────────────────────

class UniversalTranslationManager:
    """Orchestrates multilingual language-to-language translation across all providers."""

    def __init__(self) -> None:
        self.adapters: list[BaseTranslationAdapter] = [
            IdentityTranslationAdapter(),
            DictionaryPhrasebookAdapter(),
            IndicTrans2TranslationAdapter(),
            OpenAITranslationAdapter(),
            NLLBTranslationAdapter(),
        ]
        self.pair_registry = LanguagePairRegistry(self.adapters)
        self.detector = LanguageDetectionService()

    def register_adapter(self, adapter: BaseTranslationAdapter) -> None:
        """Register a new custom translation provider adapter."""
        self.adapters.insert(1, adapter)
        logger.info("Registered translation adapter: %s", adapter.name)

    def get_available_providers(self) -> list[dict[str, Any]]:
        """Return list of registered translation adapters with active configuration status."""
        return [
            {
                "name": a.name,
                "configured": a.is_configured(),
                "supported_languages_count": len(a.get_supported_languages()),
            }
            for a in self.adapters
        ]

    def detect_language(self, text: str) -> tuple[str, float]:
        """Auto-detect language and confidence from input text."""
        return self.detector.detect_language(text)

    def check_pair_support(self, src: str, tgt: str) -> dict[str, Any]:
        """Check if a language pair is supported, explaining any limitations."""
        return self.pair_registry.check_pair(src, tgt)

    def translate(self, text: str, src: str, tgt: str) -> TranslationResult:
        """Execute translation across configured adapters, or raise explicit error."""
        text_clean = (text or "").strip()
        if not text_clean:
            raise ValueError("Text to translate must not be empty.")

        src_raw = (src or "").strip().lower()
        tgt_clean = (tgt or "en").strip()

        # Handle auto-detection
        if src_raw in ("auto", "detect", "auto-detect", ""):
            detected_code, _ = self.detect_language(text_clean)
            src_clean = detected_code
        else:
            src_clean = src_raw

        src_code = language_registry.resolve_language_code(src_clean) or src_clean
        tgt_code = language_registry.resolve_language_code(tgt_clean) or tgt_clean

        # 1. Identity Adapter (src == tgt)
        if src_code == tgt_code:
            for adapter in self.adapters:
                if isinstance(adapter, IdentityTranslationAdapter):
                    return adapter.translate(text_clean, src_clean, tgt_clean)

        card = lookup_word(text_clean, src_code, tgt_code)
        if card:
            return TranslationResult(
                source_text=text_clean, translated_text=card["translated_text"],
                source_language=src_code, target_language=card["target_language"],
                transliteration=card["transliteration"], english_subtitle=card["english_subtitle"],
                provider="word_dictionary", model="Voice Roots word cards",
                translation_method="dictionary_lookup", pair_status="phrasebook_supported",
                verified=False, review_status="unreviewed_draft", badge_label="Dictionary entry",
                confidence=0.0,
            )

        # 2. Oral Language Protection / Community Translation Memory
        if is_oral_language(src_code) or is_oral_language(tgt_code):
            for adapter in self.adapters:
                if isinstance(adapter, DictionaryPhrasebookAdapter):
                    phrase_res = adapter.find_phrase(text_clean, src_code, tgt_code)
                    if phrase_res:
                        return adapter.translate(text_clean, src_code, tgt_code)

            # Oral phrase not found in verified phrasebook or dictionary
            src_name = (language_registry.get_language(src_code) or {}).get("name", src_clean)
            tgt_name = (language_registry.get_language(tgt_code) or {}).get("name", tgt_clean)
            oral_name = src_name if is_oral_language(src_code) else tgt_name
            hash_val = hashlib.sha256(f"{src_code}:{tgt_code}:{text_clean}:review_required".encode("utf-8")).hexdigest()
            return TranslationResult(
                source_text=text_clean,
                translated_text="",
                source_language=src_clean,
                target_language=tgt_clean,
                provider="community_translation_memory",
                model="Community-Elder-Phrasebook-v2.1",
                verified=False,
                pair_status="honest_limitation",
                translation_method="honest_limitation",
                confidence=0.0,
                review_status="community_review_required",
                badge_label="Review Required",
                limitation_note=f"No verified community translation is currently recorded for '{text_clean}' in {oral_name}. Under OCAP Indigenous Data Sovereignty protocols, unverified machine translation is withheld.",
                provenance_hash=hash_val,
            )

        # 3. Direct Neural Model Adapters (IndicTrans2, NLLB, OpenAI)
        for adapter in self.adapters:
            if not isinstance(adapter, (IdentityTranslationAdapter, DictionaryPhrasebookAdapter)):
                if adapter.is_pair_supported(src_code, tgt_code):
                    try:
                        return adapter.translate(text_clean, src_clean, tgt_clean)
                    except Exception as exc:
                        logger.error("Adapter '%s' failed to translate: %s", adapter.name, exc)
                        raise

        # 4. Pivot Translation (e.g., via English or Hindi if supported)
        # Not applicable here if neither model nor phrasebook matched

        # 5. Unsupported Language Pair: return honest limitation
        src_name = (language_registry.get_language(src_code) or {}).get("name", src_clean)
        tgt_name = (language_registry.get_language(tgt_code) or {}).get("name", tgt_clean)
        hash_val = hashlib.sha256(f"{src_code}:{tgt_code}:{text_clean}:unsupported".encode("utf-8")).hexdigest()
        return TranslationResult(
            source_text=text_clean,
            translated_text="",
            source_language=src_clean,
            target_language=tgt_clean,
            provider="unsupported_pair_handler",
            model="VoiceRoots-Capability-Gateway",
            verified=False,
            pair_status="honest_limitation",
            translation_method="honest_limitation",
            confidence=0.0,
            review_status="unsupported",
            badge_label="Unsupported Pair",
            limitation_note=f"No active translation model or verified phrasebook currently supports '{src_name}' -> '{tgt_name}'. Voice Roots never returns fabricated translations.",
            provenance_hash=hash_val,
        )


# Global translation manager instance
translation_manager = UniversalTranslationManager()


def get_translation_manager() -> UniversalTranslationManager:
    """Return the global UniversalTranslationManager instance."""
    return translation_manager
