<div align="center">

<img src="./public/smriticare-logo.png" alt="SmritiCare Logo" width="420" />

**An AI-Assisted Cognitive Gaming, Routine Management & Remote Care Platform for Elderly Dementia Patients in North India.**

[![SIH 2026](https://img.shields.io/badge/Smart%20India%20Hackathon-2026-FBC02D?style=for-the-badge&logo=trophy&logoColor=1A152E)](https://github.com/Celestial-tech100/SmritiCare)
[![React 19](https://img.shields.io/badge/React-19-512DA8?style=for-the-badge&logo=react&logoColor=white)](https://react.dev)
[![Vite 8](https://img.shields.io/badge/Vite-8-7450C8?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev)
[![MongoDB Atlas](https://img.shields.io/badge/MongoDB-Atlas-2E7D32?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Leaflet Maps](https://img.shields.io/badge/Maps-OpenStreetMap%20%2B%20Leaflet-0288D1?style=for-the-badge&logo=openstreetmap&logoColor=white)](https://leafletjs.com)
[![Bilingual](https://img.shields.io/badge/Language-English%20%7C%20%E0%A4%B9%E0%A4%BF%E0%A4%82%E0%A4%A6%E0%A5%80-FBC02D?style=for-the-badge)](https://github.com/Celestial-tech100/SmritiCare)
[![Security](https://img.shields.io/badge/Security-Hardened%20%26%20Rate--Limited-C62828?style=for-the-badge&logo=shield&logoColor=white)](https://github.com/Celestial-tech100/SmritiCare)

*Built for **Smart India Hackathon (SIH) 2026** — connecting **Patients**, **Caregivers**, **Doctors**, and **Administrators** in one accessible, calm, senior-first web platform.*

</div>

---

## 🖼️ Screenshots
*(Save real screenshots from your running app into `docs/images/` as `homepage.png`, `patient-dashboard.png`, and `caregiver-portal.png` to display them here automatically!)*

<!--
| 🏠 Homepage & Role Portals | 🧓 Patient Dashboard | 🤝 Caregiver & Doctor View |
| :---: | :---: | :---: |
| ![Homepage](./docs/images/homepage.png) | ![Patient Dashboard](./docs/images/patient-dashboard.png) | ![Caregiver Portal](./docs/images/caregiver-portal.png) |
-->

---

## ✨ Core Features

### 🔐 Four Dedicated Role Portals & Strict Hierarchy
- 👑 **Super Admin (`SC-SUPER-001`):** Full platform ownership — approves/rejects new **Admin** and **Doctor** registrations, creates additional Super Admin or Admin accounts, manages all profiles, controls Care Plan pricing & consultation fees, overrides care team assignments, views read-only patient progress reports, and controls whether the login setup option is unlocked.
- 🛡️ **Admin (`SC-ADM-*`):** Manages **Doctors**, **Caregivers**, and **Patients** (cannot create or edit Admin/Super Admin accounts), appoints **Doctors → Patients**, assigns **Caregivers → Doctors** via the dedicated **Doctors & Teams** page, tracks **Treatment Completed** KPI counts, and publishes care directives.
- 🩺 **Doctor (`SC-DOC-*`):** Sees patients appointed to them, assigns **Caregivers from their own team** to patients, sets **3 Safe-Zone GPS Locations** (`Home`, `Hospital`, `Temple`) with draggable map pins & `200m–10 km` radii, reviews weekly progress trend charts and medicine lists, writes **Doctor's Remarks** on printable/PDF reports, issues clinical guidance, and marks patients **Treatment Completed / Reopen**.
- 🤝 **Caregiver (`SC-CG-*`):** Monitors assigned patients (automatically inherits all previous history, photos, reports & directives upon reassignment), manages the patient's **Medicine List & Pill Strip Photos**, uploads/edits real **Family Photos** for *Family Vault*, tracks live GPS & overdue dose alerts, and exports A4 PDF progress reports.
- 🧓 **Patient (`SC-PAT-*`):** Zero-clutter senior dashboard featuring the **Timed Medicine Pillbox** (with strip photo thumbnails & missed-dose reminders), **Hydration (Jal-Paan)** tracker, **Mood Check-in**, **SmritiCare Tenure & Improvement Card**, read-only **Medicine List**, **Live GPS Sharing**, **Emergency SOS** modal (with live Google Maps pin link), and **5 progressive cognitive games**.

---

### 🎮 Progressive 5-Game Cognitive Suite (Plan + Level Gated)
| # | Game | Tier | Required Plan | Unlock Rule |
| :---: | :--- | :---: | :---: | :--- |
| 1 | 🌅 **Sequence Order (*Din-Charya*)** | Beginner (Easy) | 🟢 Smriti Basic (Free) | Unlocked from Day 1 |
| 2 | 📸 **Family Vault (*Tasveer Pehchano*)** | Intermediate (Normal) | 🟢 Smriti Basic (Free) | Win Game 1 |
| 3 | 🧩 **Tile Match (*Smriti Mel*, up to Lv 8)** | Advanced (Hard) | 🟡 Family Care Pro | Win Game 2 |
| 4 | ↔️ **Left–Right Thinking** | Expert | 🟡 Family Care Pro | Complete Game 3 **Level 5** |
| 5 | 🗺️ **Route Map Challenge (3×3 → 5×6 maps)** | Master | 🟣 Neuro-Clinic Complete | Win Game 4 |

> 💡 **No-Spoiler Memory Testing:** Caregivers upload real photos (Grandchild, Son, Daughter, Wife/Husband, Family) — automatically compressed and displayed **unlabeled** in *Family Vault* so the patient recalls from memory.

---

### 📊 Clinical Tracking, Reporting & Billing
- 🗓️ **Full Historical Database:** Day-by-day `medHistory` and `dailyHistory` archiving with automatic day rollover — tracking exact medicine timings, hydration, mood, and game sessions from Day 1 to latest update.
- 📈 **Weekly Progress Trend Graph:** Dual-series SVG chart plotting Cognitive Health Score (%) and daily Medicine Adherence (%) with `7 Days | 14 Days | All` toggles.
- 📄 **One-Click A4 PDF Exports:** Pure-browser PDF generation for both **Patient Progress Reports** (including Tenure, Trend summary, Medicine List, History & Doctor's Remarks) and **Payment Receipts**.
- 💳 **Dynamic Care Plans & Consultation Fees:** Super Admin can edit existing plans, add new plans, and configure custom consultation types & fees (`₹`). Includes UPI QR checkout with UTR reference tracking.

---

### 📍 Live Browser GPS & 3 Safe Zones (OpenStreetMap + Leaflet)
- 🆓 **Zero-API-Key Interactive Maps:** Powered by `leaflet` + OpenStreetMap + Nominatim address search.
- 🏡🏥🛕 **3 Independent Safe Zones:** Doctors set **Home**, **Hospital**, and **Temple** via area search, current GPS, or by dragging the colored pin directly on the map and clicking **Confirm**.
- 📏 **Flexible Radii:** Configurable from **`200m` up to `10 km`** with real Haversine distance alerts, **Directions in Google Maps**, and **SOS live pin links**.

---

### 🔒 Security & Architecture
- 🚫 **Production Source Map Protection:** Source maps disabled in production builds and `/*.map`, `/assets/*.map`, `/.env*`, and `/server/*` blocked via `netlify.toml`.
- 🛡️ **Server-Side Security Utility (`server/security.mjs`):** Sliding-window rate limiting (`/api/send-otp`, `/api/db`, `/api/billing/quote`), strict CORS & security headers (`HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-store`), plaintext password stripping, generic non-leaking error responses, and validated patient ID paths.
- 💰 **Server-Side Pricing Endpoint:** Authoritative `POST /api/billing/quote` prevents client-side fee tampering.
- ✉️ **Email OTP Verification:** Real Gmail SMTP OTP via `nodemailer` (`server/otp-server.mjs` locally, `netlify/functions/send-otp.mjs` on Netlify) with zero credentials committed to Git.
- ☁️ **Database Sync:** **MongoDB Atlas** (`server/mongo-adapter.mjs` + `netlify/functions/db.mjs`) with automatic **IndexedDB + LocalStorage** fallback and local file DB support for offline resilience.
- ⚡ **Code-Splitting:** Route-level `React.lazy()` + `Suspense` keeps initial bundles fast on older mobile devices.

---

## 🛠️ Tech Stack
| Layer | Technology |
| :--- | :--- |
| 🎨 **Frontend** | React 19, Vite 8, Pure CSS (Light **Royal Violet & Buttercup Gold** theme + soft cursor-reactive alabaster/lavender gradient backdrop) |
| 🗺️ **Maps & GPS** | Leaflet + OpenStreetMap + Nominatim Geocoding |
| ⚙️ **Backend / Serverless** | Node.js HTTP server (`server/otp-server.mjs`), Netlify Functions (`netlify/functions/`) |
| 🗄️ **Database** | MongoDB Atlas + IndexedDB + LocalStorage mirror |
| 📧 **Email OTP** | Nodemailer (Gmail SMTP App Password) |

---

## 🚀 Local Setup

1. **Clone and install dependencies:**
   ```bash
   git clone https://github.com/Celestial-tech100/SmritiCare.git
   cd SmritiCare
   npm install
   ```

2. **Configure environment variables:**
   Create a local `.env` file *(git-ignored — never commit it to GitHub)*:
   ```env
   VITE_DEMO_ACCESS_CODE=SIH2026
   VITE_CAREGIVER_PIN=1234
   VITE_OTP_API_URL=/api/send-otp

   # Gmail SMTP OTP (server-side only)
   GMAIL_USER=your-gmail@gmail.com
   GMAIL_APP_PASSWORD=your16letterapppwd

   # MongoDB Atlas (server-side only)
   MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
   MONGODB_DB_NAME=smriticare
   ```

3. **Run development server** *(auto-starts local backend on port `5050`)*:
   ```bash
   npm run dev
   ```

4. **Lint & build for production:**
   ```bash
   npm run lint
   npm run build
   ```

---

## ☁️ Netlify Deployment Checklist
Set these **Environment Variables** in **Netlify → Site configuration → Environment variables**:
- `GMAIL_USER` — your sender Gmail
- `GMAIL_APP_PASSWORD` — secret (16-letter Google App Password)
- `MONGODB_URI` — secret (MongoDB Atlas connection string with `0.0.0.0/0` enabled in Atlas Network Access)
- `MONGODB_DB_NAME` — `smriticare`

> ⚠️ **Security Tip:** Never place API keys (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`), `GMAIL_APP_PASSWORD`, or `MONGODB_URI` in any `VITE_*` variable or commit `.env` to GitHub.

---

<div align="center">

Made with ❤️ for Elderly Care & Family Caregivers • **SmritiCare — DIVYA** 🪔

</div>
