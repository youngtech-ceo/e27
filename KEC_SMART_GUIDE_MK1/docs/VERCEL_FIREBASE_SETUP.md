# KEC Smart Guide MK1 — Model 1 Setup (Firebase + Vercel)

## 1. How the Main Entry & Database Work
1. **Main Entry (`frontend/index.html` → `/`)**:
   - Displays the blinking AI Eye Face intended for the smartphone mounted on top of the robot.
   - Visitor taps **Tap to Ask a Question** (voice or text).
2. **Two-Tier Answer Engine**:
   - **Tier 1 (Firebase First)**: Searches `knowledgeItems` in Cloud Firestore where `status == "APPROVED"`.
   - **Tier 2 (Google Search + AI Fallback)**: If no verified Firebase match exists, calls Vercel Serverless Function `POST /api/ask`, which runs Google/Web search + Gemini AI synthesis on the server.
3. **Admin Panel (`/admin`)**:
   - Admins sign in via Firebase Auth to Add, Edit, Approve, Reject, Archive, or Delete records in Firestore.

## 2. Firebase Setup
1. Create a project in Firebase Console.
2. Enable **Authentication** (Email/Password) and **Cloud Firestore**.
3. Deploy rules and indexes from `firebase/firestore.rules` and `firebase/firestore.indexes.json`.
4. Create an admin user in Firebase Auth, then create a matching document in Firestore `users/{uid}`:
   ```json
   {
     "email": "admin@yourcollege.edu",
     "displayName": "KEC Project Lead",
     "role": "SUPER_ADMIN",
     "active": true
   }
   ```

## 3. Publish on Vercel
1. Push the repository to GitHub/GitLab/Bitbucket.
2. Import the repository in **Vercel** and set **Root Directory** to `KEC_SMART_GUIDE_MK1/frontend`.
3. Add **Environment Variables** in Vercel Project Settings:
   - Public Firebase config (safe for frontend):
     - `VITE_FIREBASE_API_KEY`
     - `VITE_FIREBASE_AUTH_DOMAIN`
     - `VITE_FIREBASE_PROJECT_ID`
     - `VITE_FIREBASE_STORAGE_BUCKET`
     - `VITE_FIREBASE_MESSAGING_SENDER_ID`
     - `VITE_FIREBASE_APP_ID`
   - Server-only secrets for `/api/ask` (never prefixed with `VITE_`):
     - `GEMINI_API_KEY`
     - `WEB_SEARCH_PROVIDER` (`gemini_grounding`, `google_cse`, or `serper`)
     - `WEB_SEARCH_API_KEY` (if using `google_cse` or `serper`)
     - `GOOGLE_CSE_ID` (if using `google_cse`)
4. Deploy! `frontend/vercel.json` routes `/api/ask` to the serverless function and `/admin` to the React SPA.
