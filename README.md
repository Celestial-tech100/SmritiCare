# SmritiCare 🧠🪔

**An AI-Powered Cognitive Stimulation, Reminiscence & Daily Routine Assistance Platform for Elderly Dementia Patients in North India.**

Built for the **Smart India Hackathon (SIH) 2026**, SmritiCare tackles the complex challenges of neurocognitive decline, Alzheimer's, and dementia by combining empathetic, culturally localized cognitive exercises with continuous clinical telemetry and family caregiver peace of mind.

---

## 🎯 The Problem

Over 8.8 million senior citizens in India live with dementia. Existing digital solutions fail them because:

1. **Westernized Contexts:** Symbols, stories, and prompts feel foreign and alienating to North Indian elders.
2. **Cognitive & Motor Barriers:** Overly complex nested menus, small font sizes, low contrast, and absence of audio cues cause frustration.
3. **Caregiver Blindspots:** Families lack objective data on medication adherence, cognitive trajectory, and sundowning syndrome (twilight agitation spikes).

---

## ✨ Key Features & Architecture

### 👵 1. Patient Interface (Zero Cognitive Friction)

- **"Golden Memories & Tulsi" UI Theme:** Warm Royal Indigo (`#4A2882`), Saffron Gold (`#E89C19`), and Soft Tulsi Green (`#2E7D32`) on glare-free warm ivory backgrounds.
- **Bilingual Switcher (हिन्दी / English):** Complete one-tap language switching across all screens, buttons, and prompts.
- **"Bolti Smriti" (Web Speech API Voice Guidance):** Native speech synthesis in Hindi and Indian English designed for seniors with cataracts or low literacy.
- **Elder Font Scaler (A / A+ / A++):** Instant dynamic font scaling across the entire application.
- **🚨 Lal Ghanti (Emergency S.O.S):** High-visibility one-tap emergency beacon that reassures the elder while simulating family and doctor notifications.
- **Daily Living Hub:**
  - **3-Slot Medication Pillbox:** Morning, Afternoon, and Night tracker with audio feedback.
  - **💧 Jal-Paan (Hydration Tracker):** Visual 8-glass water counter with gentle water drop audio cues.
  - **🪷 Sundowning Mood Check:** Daily emotional check-in to track evening agitation.

### 🧠 2. Cognitive Stimulation & Reminiscence Suite

- **🧩 Smriti Mel (3D Tile Matching):**
  - Smooth 3D card-flip animations with North Indian motifs (🪔 Diya, 🥭 Mango, 🪷 Lotus, 🛕 Temple, 🦚 Peacock, 🐘 Elephant, ☕ Chai, 🪁 Patang).
  - Web Audio API acoustic feedback (temple bell chimes, victory fanfare, gentle mismatch tones).
  - Fatigue management: Patients can stop anytime with positive reinforcement ("🎉 Shabaash!").
- **📸 Tasveer Pehchano (Family Reminiscence Vault):**
  - Clinical Reminiscence Therapy presenting family moments and heritage landmarks with gentle hints and zero punitive scoring.
- **🌅 Din-Charya (Daily Routine Sequencer):**
  - Executive function exercise: reordering morning activities (Waking up ➔ Brushing ➔ Chai ➔ Medicine).

### 📊 3. Caregiver Command Center & Clinical Telemetry (PIN: 1234)

- **7-Day Medication Adherence:** Percentage rate and slot-by-slot history.
- **Cognitive Agility Curve:** Interactive SVG chart illustrating stamina, moves, and reaction latency trends.
- **Sundowning Radar:** Tracking twilight anxiety spikes to assist doctors in adjusting schedules.
- **Anti-Wandering GPS Geofencing:** Visual radius tracker confirming the patient is within safe home boundaries.
- **📋 1-Click Neurologist Clinical Report:** Formatted summary ready to print or export as PDF for doctor visits.

---

## 🛠️ Tech Stack

- **Frontend:** React 19, Vite
- **Styling:** CSS3 Design Tokens, 3D CSS Perspectives (`preserve-3d`), Custom Keyframe Animations
- **Acoustic Engine:** Native Web Audio API (Synthesized bronze bells, chimes & melodies with zero external MP3 dependencies)
- **Voice Engine:** Web Speech Synthesis API (`hi-IN` & `en-IN`)
- **Data Visualizations:** Pure React SVG Charts (Zero heavy external chart dependencies)

---

## 🚀 How to Run Locally

1. **Clone the repository:**

   ```bash
   git clone https://github.com/Celestial-tech100/SmritiCare.git
   cd SmritiCare
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Start the local development server:**

   ```bash
   npm run dev
   ```

4. **Default Caregiver Access PIN:** `1234`
