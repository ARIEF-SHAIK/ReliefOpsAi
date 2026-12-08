# Product Requirements Document (PRD) — ReliefOps AI

## 1. Problem
- **Who experiences the problem?** Civilians affected by sudden disasters (floods, earthquakes, fires, medical emergencies) and government emergency operations administrators coordinating relief.
- **What are they trying to achieve?** Affected citizens need to report urgent emergencies and supply needs rapidly without navigating complex forms under stress or language barriers. Government admins need structured, verified situational data and coordinated resource dispatch.
- **What makes the current approach difficult?** Lengthy English-only forms slow down panicked callers, unstructured messages omit critical facts (population affected, water/medical urgency), and manual resource matching delays dispatch.

## 2. Target user
- **Primary user 1 (Public Reporter):** Citizen or local responder reporting an emergency on mobile or desktop in English, Hindi, or Telugu.
- **Primary user 2 (Government Admin):** Emergency Operations Center (EOC) officer authenticating into the command dashboard to triage reports, manage stock/suppliers/vehicles, trigger multi-agent coordination, and approve relief dispatches.

## 3. Proposed solution
- **One-sentence description:** ReliefOps AI is a multilingual, voice-first emergency reporting and multi-agent relief coordination platform supporting English, Hindi, and Telugu speech input, structured Gemini extraction, and human-approved dispatch planning.
- **Core user journey (Slice 1 — Public Voice-First Reporting):**
  1. Reporter selects English, Hindi, or Telugu (no login required).
  2. Taps a large microphone button (or uses manual text fallback) and describes the emergency naturally.
  3. Speech is captured/transcribed in the original language and preserved verbatim.
  4. Backend extracts the 9 structured emergency fields via Gemini (or explicit deterministic fallback if API key is unavailable), marking unknown fields without inventing data.
  5. System asks concise localized follow-up questions for missing essential fields (with optional TTS read-aloud and voice/text reply).
  6. Reporter reviews, edits if needed, and confirms submission.
  7. Backend persists the report and queues the initial multi-agent coordination analysis (`pending_approval` for admin review).

## 4. MVP scope
### Must have (Incremental Delivery)
- [ ] **Slice 1 (Immediate):** Multilingual (EN/HI/TE) voice-first public emergency reporting + manual fallback + follow-up questions + TTS + backend persistence + initial coordination trigger + backend-protected Admin Auth foundation.
- [ ] **Slice 2:** Government Admin Login & Emergency Command Dashboard (reports with original transcript + English translation, affected areas).
- [ ] **Slice 3:** Disaster & Affected Area Interactive Map + Inventory, Supplier, and Vehicle Management.
- [ ] **Slice 4:** Multi-Agent AI Control Centre (Situation, Inventory, Supplier, Route, Dispatch, Orchestrator) + Relief Delivery Approval & Tracking.

### Explicitly out of scope
- Public user registration / self-signup
- Unauthenticated admin actions
- Claiming simulated vehicle positions, weather, or road status are live telemetry

## 5. AI feature
- **User input:** Natural-language emergency transcript (voice or text) in English, Hindi, or Telugu, plus follow-up answers.
- **Model/API:** Google Gemini API (`GEMINI_API_KEY` via server `.env`) with strict JSON schema output.
- **Expected structured output:** `emergencyType`, `areaLocation`, `affectedPopulation`, `foodSupplies`, `waterRequirements`, `medicalRequirements`, `clothingOtherSupplies`, `urgentMedicalConcerns`, `additionalInfo`, `severity`, `englishTranslation`, `missingFields`, `followUpQuestions`.
- **Fallback if API/key/network is unavailable:** Explicitly labelled deterministic multilingual keyword/numeric parser (`fallback_parser`) that never fabricates unstated values and asks localized follow-up questions.
- **How to verify:** Health endpoint reports `aiConfigured`, extraction responses return `extractionMode` (`live_gemini` vs `fallback_parser`), and UI badges clearly indicate the mode.

## 6. Technical plan
- **Frontend:** React + TypeScript + Vite + Tailwind CSS + Lucide Icons
- **Backend:** Node.js (`v22.16.0`) + Express + Zod
- **Database/storage:** SQLite via built-in `node:sqlite` (`DatabaseSync`)
- **Auth:** Server-side `.env` admin credentials + HMAC-SHA256 `HttpOnly` signed session cookie (`requireAdmin` middleware)
- **Environment variables:** `PORT`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `DB_PATH`

## 7. Acceptance criteria (Slice 1)
- [ ] Public user can access `/` without logging in and submit a report in English, Hindi, or Telugu.
- [ ] Voice capture works via Web Speech API and falls back smoothly to manual text entry when unavailable or denied.
- [ ] Original-language transcript is preserved verbatim alongside extracted fields and English translation.
- [ ] Missing essential information triggers follow-up questions instead of fabricated defaults.
- [ ] Confirmed reports persist in SQLite and trigger an initial coordination plan record.
- [ ] Admin endpoints enforce backend authentication (`401` when unauthenticated).
