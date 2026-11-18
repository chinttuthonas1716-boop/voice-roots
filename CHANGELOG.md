# Voice Roots — Changelog

All notable changes to the Voice Roots platform are documented in this file.

---

## [2.2.0] - 2026-11-18

### Fixed
- **Greeting Translation Meaning Distortion (BUG-1)**:
  - Eliminated added words from greeting translations in `backend/translation_service.py` and `web/src/app/api/translate/route.ts`.
  - English "hello" now strictly translates to "నమస్కారం." in Telugu and "Hello." in English without appending unsaid words ("స్వాగతం" or "నా క్షేమం").
  - Added regression test `test_greeting_translation_accuracy_no_meaning_distortion` in `tests/test_multilingual_translation_engine.py`.

### Added
- **Audio Upload & Direct Translation Pipeline (BUG-2 & BUG-3)**:
  - Added mode switcher tabs to `/translate`: `[ ✍️ Direct Text Translation ]` and `[ 🎙️ Audio Upload & Translation ]`.
  - Implemented complete 3-stage Audio-to-Translation workflow:
    1. Audio file dropzone & selector supporting `.wav`, `.mp3`, `.m4a`, `.webm`, `.ogg`, `.flac` up to 25 MB with audio player preview and SHA-256 bit-integrity check.
    2. Local Whisper Speech-to-Text ASR (`whisper-base`) transcribing original speech into authentic phonetic tokens.
    3. Editable transcript inspection interface allowing users to correct any ASR inaccuracies before translation.
    4. Machine Translation (MT) into target language with distinct model attribution, WER/CER linguistic rates, and unreviewed AI draft indicators.
    5. Web Speech Text-to-Speech (TTS) audio playback and 1-click Community Elder Review integration.
- **Architectural Boundary Enforcement**:
  - Maintained strict physical and conceptual separation between Speech-to-Text (ASR), Machine Translation (MT), and Text-to-Speech (TTS).

---

## [2.1.0] - 2026-11-18

### Added
- **Unified Production Header (`SiteHeader` / `Navbar.tsx`)**:
  - Replaced legacy navigation and fragmented hero sub-headers with a single, production-grade 3-zone sticky navigation bar.
  - Desktop height fixed at 76px (`h-[76px]`) with smooth backdrop blur (`backdrop-blur-xl`), deep forest background (`#071A13`/90), and gold active indicators.
- **Botanical Brand Logo (`BrandLogo.tsx`)**:
  - Custom SVG emblem combining an indigenous sprouting seed and soundwave acoustics.
  - Pulsing amber/emerald ambient beacon, serif typography ("VOICE ROOTS"), and responsive tagline ("Oral Heritage & Data Sovereignty").
- **Desktop Navigation Dropdowns (`DesktopNavigation.tsx`, `NavDropdown.tsx`)**:
  - Clean horizontal navigation organizing all 12 platform destinations without squishing or text wrapping:
    - `Home` (`/`)
    - `Studio` ▾ (`/record`, `/upload`, `/dashboard`)
    - `Translate` (`/translate` with gold WER/CER badge)
    - `Explore` ▾ (`/explore`, `/dictionary`, `/archive`)
    - `Governance` ▾ (`/registry`, `/reviewer`, `/flow`)
    - `Docs & About` ▾ (`/flow`, `/docs`, `/about`, `/download`)
  - Full keyboard accessibility (Escape to dismiss, Tab, Enter) and mutual exclusivity coordination.
- **Global Search Modal (`SearchModal.tsx`)**:
  - Keyboard trigger (`Cmd+K` / `Ctrl+K`) or search button click.
  - Pre-populated popular query chips (e.g. *Gondi harvest*, *Koya medicinal*, *Santhali oral history*) and direct routing to `/dictionary`.
- **Accessible Language Selector (`LanguageSelector.tsx`)**:
  - Support for 6 languages with native script names and regional flags: English, Telugu (తెలుగు), Hindi (हिन्दी), Tamil (தமிழ்), Kannada (ಕನ್ನಡ), Malayalam (മലയാളം).
- **Production Account Menu (`UserAccountMenu.tsx`)**:
  - User initials avatar, role badge (`Verified Elder`, `Linguist`, `Contributor`), community clan attribution, direct vault/profile links, 1-click demo switcher, and secure sign out.
- **Mobile Navigation Drawer (`MobileNavigation.tsx`)**:
  - Full-height slide-over drawer with 4 clear categories covering all 12 destinations.
  - Native script language grid and 48px+ touch targets meeting mobile accessibility guidelines.
- **Hero Canopy Status Bar (`web/src/app/page.tsx`)**:
  - Converted previous duplicate inner navbar into an editorial Living Oral Canopy status bar and mode switcher ("Oral Sanctuary" | "Community Collective").

### Fixed
- **Mobile Cellular Disconnects (Error 1033)**: Resolved Cloudflare ephemeral tunnel dropouts by switching to persistent HTTP/2 over IPv4 and providing direct local Wi-Fi IP access (`http://192.168.1.8:3000`).
- **Duplicate Navigation**: Removed inner navbar inside hero card that previously competed with the top-level site header.
- **Mobile Viewport Overflow**: Replaced verbose text buttons with compact icon buttons on viewports $< 400$px, ensuring zero horizontal overflow on mobile screens.

### Verified
- Automated Playwright browser tests across Desktop Large (1440x900) and Mobile Phone (390x844).
- Clean Next.js production compilation of all 58/58 routes.
- TypeScript check passed with 0 errors.

---

## [2.0.0] - 2026-11-17

### Added
- Real-time WER (Word Error Rate), CER (Character Error Rate), and chrF phonetic scoring in translation interface.
- Voice Roots AI Navigation & Help Bot (`AINavigationBot.tsx`) with grounded RAG search and voice read-aloud.
- Official Google Sign-In and Sign-Up integration with fallback credential authentication.
- Offline PWA and local draft sync for field recordings without internet.
- Dynamic 4-tier language discovery architecture.
