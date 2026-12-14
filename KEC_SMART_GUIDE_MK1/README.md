# KEC SMART GUIDE MK1 — AI-Powered Mobile Campus Guide Robot

Software system for **Kongu Engineering College (KEC)** (`https://www.kongu.ac.in/`), structured for step-by-step modular development.

## Model 1 (Current Live Stage)
1. **Main Entry (`KEC_SMART_GUIDE_MK1/frontend/index.html` → `/`)**:
   - Full-screen blinking AI Eye Face for the smartphone mounted on top of the robot.
   - **Tap to Ask a Question** (voice recognition + typed fallback) with instant barge-in (stops speaking immediately when the visitor speaks/taps).
   - **Focused Direct Answers**: Returns only the exact requested fact by default (expanding full details on `"explain in detail"` / follow-ups) with typo tolerance (`princple`, `collage`, etc.).
   - **Two-Tier Knowledge Pipeline**:
     1. Searches verified `kongu.ac.in` & Firebase Firestore `APPROVED` records first (`Principal`, `Correspondent`, `HoDs`, `Library`, `Placements`, `Hostels`, `Admissions`, `Transport`, `TBI@KEC`, `Contacts`).
     2. Falls back to server-side `/api/ask` (Gemini `gemini-flash-lite-latest` + multi-provider AI + web context) with multi-turn **Conversation History** and **English / Tamil (`தமிழ்`)** support.
   - **Natural Voice (`/api/tts`)**: Supports OpenAI / ElevenLabs / Gemini Neural TTS (`gemini-2.5-flash-preview-tts`) with smart natural browser voice fallback.
2. **User-Friendly Admin Panel (`/admin`)**:
   - Manage Firestore `knowledgeItems`, approve/reject pending entries, one-click sync verified `kongu.ac.in` records, test AI/Google fallback, and review stored visitor conversations.
3. **Vercel Deployment Ready**:
   - Root [vercel.json](../vercel.json), [package.json](../package.json), [api/ask.ts](../api/ask.ts), and [api/tts.ts](../api/tts.ts) allow deploying directly from the GitHub repository root (`youngtech-ceo/e27`) or from `KEC_SMART_GUIDE_MK1/frontend`.
