# AEGISLIGHT — Digital Protection & Human Continuity Platform

**Your Digital Bodyguard. Your Privacy. Your Control.**  
Built for **#BuildHybridAI 2026** using **Firebase AI Logic Hybrid Inference SDK**, React, TypeScript, Tailwind CSS, Three.js / React Three Fiber, Framer Motion, and PDF.js.

---

## Core Architecture

1. **GUARD — Digital Threat Intelligence (`src/pages/Guard`)**
   - Analyzes webpage text, alerts, and contract excerpts strictly on-device (`ONLY_ON_DEVICE` + local deterministic scanner).
   - Evaluates 6 risk dimensions (Urgency Pressure, Financial Pressure, Unverified Claims, Payment Instructions, Hidden Conditions, Manipulative Wording) into a transparent **Risk DNA** score without accusing unverified items of fraud.
   - Rewrites confusing clauses into plain English and transfers selected content straight into Airlock.

2. **AIRLOCK — Privacy-First Document Intelligence (`src/pages/Airlock`)**
   - Extracts PDFs strictly locally in the browser using **PDF.js** (`src/features/redaction/pdfExtractor.ts`).
   - Detects emails, phones, SSNs, card numbers (Luhn-checked), bank accounts, street addresses, and names locally (`src/features/redaction/piiDetector.ts`), optionally assisted by on-device Gemini Nano (`ONLY_ON_DEVICE`).
   - Reversible token mappings (`[PERSON_1]`, `[SSN_ID_1]`) are stored **only** in memory and IndexedDB (`src/features/redaction/localVault.ts`) — never persisted in Firestore.
   - Enforces an explicit user consent switch before calling `InferenceMode.ONLY_IN_CLOUD` (`src/features/hybrid-ai/hybridAiRouter.ts`).
   - Includes **Cost of Signing** (`src/features/cost-calculator/costEngine.ts`) with interactive Month 1 → Year 5 horizon projection and side-by-side clause translation.

3. **RELAY — Human Responsibility Transfer (`src/pages/Relay`)**
   - Packages sanitized findings into an 8-layer **Decision Capsule** (`src/features/decision-capsule/capsuleBuilder.ts`).
   - Enables granular field sharing, recipient acceptance, clarification requests, return of responsibility, and chronological handover history backed by strict `firestore.rules`.

4. **Hybrid Inference Transparency**
   - Reads the genuine `inferenceSource` returned by `firebase/ai` (`ON_DEVICE`, `IN_CLOUD`) or explicitly reports `UNAVAILABLE` / `PROCESSING_ERROR` / `LOCAL_DETERMINISTIC` without fabricating AI labels.

---

## Local Setup

```bash
pnpm install
pnpm dev
```

### Run Automated Tests & Production Build

```bash
pnpm test
pnpm run build
pnpm run build:extension
```

### Configure Firebase & Hybrid AI Logic

1. Copy `.env.example` to `.env` and populate your Firebase Web App credentials (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, optional `VITE_FIREBASE_RECAPTCHA_SITE_KEY` for App Check), **or** configure them directly inside the app under **Settings → Firebase Setup**.
2. Enable **Firebase Authentication** (Anonymous sign-in), **Cloud Firestore**, **Firebase Remote Config**, **Firebase App Check**, and **Firebase AI Logic** in your Firebase Console.
3. Deploy Firestore rules and hosting:

```bash
firebase deploy --only firestore:rules,hosting
```

### Load the Chrome Manifest V3 Extension

1. Run `pnpm run build:extension` (bundles unpacked extension into `extension/dist/`).
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `extension/dist/`.
3. Highlight text on any webpage, right-click → **Inspect with AEGISLIGHT Privacy Airlock** (or click the toolbar icon to open the Side Panel).

---

## License

Licensed under the **Apache License 2.0** — see [LICENSE](./LICENSE).
