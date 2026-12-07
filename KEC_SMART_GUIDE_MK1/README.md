# KEC SMART GUIDE MK1 — AI-Powered Mobile Campus Guide Robot

Software system for **Kongu Engineering College (KEC)** combining:
1. **Mobile Robot Visitor Dashboard & Admin R&D Dashboard** (`frontend/`) — React, Vite, TypeScript, Tailwind CSS
2. **Firebase Backend & Security** (`backend/functions/`, `firebase/`) — Cloud Functions v2, Firestore, Auth RBAC, Gemini AI grounding, configurable Web Search adapter
3. **ESP32 Embedded Firmware** (`esp32/`) — Arduino C++ / PlatformIO for ESP32 DevKit V1 (30-pin, CP2102), HC-SR04 ultrasonic detection, four-wheel differential drive, safety watchdog & HTTP control server

## Project Status

- **Phase 1 (Frontend Dashboard)**: In progress — implementing responsive Mobile Robot Dashboard & 13-section Admin R&D Dashboard with clearly labeled development mock data (`[DEV MOCK DATA]`).
- **Phases 2–10**: Firebase backend, Firestore rules, manual entry, web research adapter, approval workflow, grounded Gemini AI assistant, ESP32 firmware, live dashboard↔ESP32 telemetry, voice assistant, and full integration tests.

> **Hardware Safety Notice**: Motor model, stall current, and final motor driver selection (e.g., two dual-channel drivers such as TB6612FNG) are provisional pending datasheet verification. Never power motors from ESP32 3.3V/USB or assume a single L293D can drive four BO motors.
