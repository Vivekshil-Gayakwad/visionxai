# VisionXAI: Explainable AI for Early Diabetic Retinopathy Screening

[![Python 3.11](https://img.shields.io/badge/Python-3.11-blue.svg)](https://www.python.org/)
[![React 18](https://img.shields.io/badge/React-18.3-cyan.svg)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688.svg)](https://fastapi.tiangolo.com/)
[![XGBoost](https://img.shields.io/badge/XGBoost-2.1+-orange.svg)](https://xgboost.readthedocs.io/)
[![ONNX Runtime](https://img.shields.io/badge/ONNX_Runtime-1.18+-lightgrey.svg)](https://onnxruntime.ai/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC.svg)](https://tailwindcss.com/)

> **A 3-Tier Human-in-the-Loop Tele-Ophthalmology Platform connecting ASHA Field Workers, Hospital Nurses, and Specialist Ophthalmologists using Tabular SHAP Risk Stratification and Retinal Grad-CAM Explainable AI.**

---

## 1. Problem Statement

Diabetic Retinopathy (DR) is a leading cause of preventable irreversible blindness among working-age adults worldwide, with **over 77 million people living with diabetes in India**. In rural and semi-urban regions (such as talukas and primary health centres across Maharashtra), two systemic bottlenecks cause severe delays in diagnosis:

1. **Severe Specialist Deficit in Rural Areas**: Most trained ophthalmologists are concentrated in urban tertiary hospitals, leaving primary health centres (PHCs) and rural sub-district hospitals without timely retinal screening or triage.
2. **Lack of Transparency & Continuum of Care**: Existing AI screening tools act as opaque "black boxes" without clinical interpretability, lack structured role handoff between community health workers (ASHA), nursing staff, and ophthalmologists, and do not provide patients or clinicians with verifiable visual explanations or accessible multilingual interfaces.

Consequently, diabetic patients frequently present only after proliferative hemorrhages or macular edema have already caused permanent vision impairment. **VisionXAI** addresses this gap by combining doorstep clinical risk triage, validated fundus photography analysis, visual and tabular Explainable AI (XAI), and verifiable tele-ophthalmology reporting in one unified, multilingual workflow.

---

## 2. Main Objectives

1. **Build a Role-Segregated 3-Tier Tele-Ophthalmology Pipeline**: Digitize end-to-end rural eye screening across **Tier 1 (ASHA Field Worker)**, **Tier 2 (Hospital Nurse)**, and **Tier 3 (Ophthalmologist)** with registry-validated onboarding (NHM, INC/MNC, NMC/MCI), strict portal isolation, and persistent patient longitudinal dossiers.
2. **Implement Dual-Stage Human-in-the-Loop Explainable AI (XAI)**: Combine a **Stage 1 XGBoost + TreeSHAP** tabular clinical risk stratifier at the community level with a **Stage 2 EfficientNet-B3 ONNX + Grad-CAM** retinal diagnostic engine at the hospital level so clinicians see both *why* a patient is flagged and *where* retinal pathology lies.
3. **Enforce Image Quality Assurance & Clinical Reporting Integrity**: Reject non-retinal or corrupted uploads before AI inference using a 9-point optical fundus validator, and enable specialists to digitally sign reports with embedded scannable QR codes pointing to publicly viewable diagnostic summaries (`?report=<PATIENT_ID>`).
4. **Deliver Inclusive Rural Accessibility**: Provide complete **English (`en`), Marathi (`mr`), and Hindi (`hi`)** translations (`389` synchronized dictionary keys per language), responsive desktop/tablet/mobile UI support, Dark/Light clinical readability modes, and single-container Docker deployment (`Render.com`).

---

## 3. Technology Stack

| Layer | Technologies & Libraries | Purpose |
| :--- | :--- | :--- |
| **Frontend UI** | React `18.3.1`, Vite `6.2.0`, Tailwind CSS `3.4.17`, `lucide-react` `1.16.0`, `canvas-confetti` `1.9.4`, `clsx`, `tailwind-merge` | Responsive SPA, 3-Tier Clinical Portals, Custom HTML5 Canvas Grad-CAM & QR rendering, Dark/Light themes, EN/MR/HI localization |
| **Backend API** | Python `3.11`, FastAPI `>=0.115.0`, Uvicorn `>=0.30.0`, Pydantic `>=2.9.0`, `python-multipart`, `python-dotenv` | REST API endpoints, input bounds validation, PBKDF2-HMAC-SHA256 authentication, CORS, SPA static hosting, server-rendered HTML report view |
| **Tabular Risk AI (Stage 1)** | XGBoost `>=2.1.0`, SHAP `>=0.46.0` (`TreeExplainer`), `scikit-learn >=1.5.0`, `joblib >=1.4.0`, `pandas >=2.2.0` | Clinical risk prediction (Low / Moderate / High) & per-feature SHAP attribution values |
| **Retinal Vision AI (Stage 2)** | ONNX Runtime `>=1.18.0`, PyTorch checkpoint (`dr_model.pth`), Pillow `>=10.4.0`, NumPy `>=1.26.0`, SciPy `>=1.11.0` | `380×380` fundus preprocessing (Ben Graham crop & CLAHE), 9-point optical validator, 5-class ETDRS DR grading (`0–4`), lesion localization (`xai_regions`), Grad-CAM saliency maps |
| **Database & Sync** | SQLite (`database/visionxai.db`, WAL mode + `PRAGMA foreign_keys=ON`), `@supabase/supabase-js` `^2.49.1` (`database/schema.sql`) | Local relational persistence (`profiles`, `patients`, `risk_assessments`, `retinal_reports`, `notifications`) with optional Supabase PostgreSQL support |
| **DevOps & Deployment** | Docker (Multi-stage `node:20-alpine` → `python:3.11-slim`), `render.yaml`, `docker-compose.yml` | Single-image build serving built Vite `dist/` assets + FastAPI Uvicorn backend on Render (`https://visionxai.onrender.com`) |

---

## 4. System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend SPA (React 18 + Vite + Tailwind CSS)"]
        UI["Multilingual UI (EN / MR / HI) + Dark/Light Mode"]
        T1["Tier 1: ASHA Portal\n(Survey & Hospital Referral)"]
        T2["Tier 2: Nurse Portal\n(Fundus Upload & DR Scan)"]
        T3["Tier 3: Doctor Portal\n(Grad-CAM Review & Sign-Off)"]
        PUB["Public Report View\n(QR + WhatsApp Share URL)"]
    end

    subgraph API["FastAPI Backend (backend/app/main.py)"]
        AUTH["Auth & Registry Guard\n(PBKDF2-SHA256 + NHM/INC/MCI Validation)"]
        RISK_API["POST /api/predict/risk\n(Startup Model Warmup)"]
        DR_API["POST /api/predict/dr\n(9-Point Optical Validator + ONNX)"]
        CRUD["Patient & Report CRUD\n(/api/patients, /fundus, /report, /notify)"]
        SSR["GET /report/{patient_id}\n(HTML-Escaped Share View)"]
    end

    subgraph AI["Dual-Stage Explainable AI Models (ai/models/)"]
        XGB["XGBoost + TreeSHAP\n(risk_model.joblib, shap_explainer.joblib)"]
        ONNX["EfficientNet-B3 ONNX\n(dr_model.onnx, 380x380 RGB)"]
    end

    subgraph Data["Persistence Layer (database/)"]
        SQLITE["SQLite (visionxai.db)\nWAL + Foreign Key Cascade"]
        SUPA["Supabase PostgreSQL\n(schema.sql)"]
    end

    T1 --> RISK_API --> XGB
    T2 --> DR_API --> ONNX
    T1 & T2 & T3 --> CRUD --> SQLITE
    T3 --> AUTH
    UI --> AUTH --> SQLITE
    PUB --> SSR --> SQLITE
    SQLITE -. "Optional Cloud Sync" .-> SUPA
```

### Key Security & Architectural Safeguards
- **Password Hashing**: PBKDF2-HMAC-SHA256 (`100,000` iterations, 16-byte random salt per user) with automatic legacy credential migration on startup in [db.py](backend/app/db.py).
- **Portal Isolation & Auth Guards**: Role-scoped login enforcement (`asha`, `nurse`, `doctor`), registry verification (`ASH-MH-*`, `RN-MH-*`, `MCI-REG-*`), and unauthenticated Footer/Workflow click interception.
- **Input & Output Hardening**: Pydantic validation bounds on patient demographics (`age` `1–120`, name/mobile constraints), `html.escape()` across all dynamic values in server-rendered `/report/{patient_id}`, `os.path.realpath` static path-traversal guard, and safe CORS configuration.
- **Referential Integrity**: SQLite `PRAGMA foreign_keys = ON` + `ON DELETE CASCADE` across patient risk assessments, clinical reports, and notifications.

---

## 5. Real Workflow & Methodology

### Stage A — Tier 1: Community Doorstep Screening (ASHA Worker)
1. **Authentication**: ASHA worker signs in via Email or 10-digit Mobile Number (`asha.worker@visionxai.org` / `+91 98220 10200`) bound to Khandala Sub-District Civil Hospital.
2. **Clinical Survey Capture**: Collects demographics (`name`, `mobile`, `age`, `gender`, `village`, `address`), systemic vitals (`hba1c`, `diabetes_duration`, `bp_systolic/diastolic`, `high_cholesterol`, `pregnancy`, `tobacco_use`), and 5 ocular symptom indicators (`blurry`, `floaters`, `dark_spots`, `faded_colors`, `night_vision`).
3. **XGBoost + TreeSHAP Risk Inference (`POST /api/predict/risk`)**:
   - Processes 15 engineered clinical features (`ai/models/feature_columns.json`) using `risk_model.joblib` and `shap_explainer.joblib`.
   - Computes risk score, risk tier (`Low` / `Moderate` / `High`), and feature attribution impacts.
4. **Hospital Appointment & Triage Sync**: Automatically assigns referral slots and creates the patient dossier (`POST /api/patients`, ID format `VX-2026-XXXX`).

### Stage B — Tier 2: Primary Care Retinal Screening (Hospital Nurse)
1. **Triage Queue & Vital Assessment**: Nurse reviews referred patients; blood pressure readings with `systolic >= 140` or `diastolic >= 90` automatically classify and display as **`Hypertensive`**.
2. **9-Point Retinal Optical Validator (`backend/app/dr_engine.py`)**: Before model inference, every uploaded image undergoes exposure, contrast, circular fundus aperture, and hemoglobin color-spectrum validation (`R/B > 1.30`, `R/G > 1.08`), rejecting landscapes, selfies, blurry dark frames, or documents (`HTTP 400`).
3. **EfficientNet-B3 ONNX Inference & Grad-CAM (`POST /api/predict/dr`)**:
   - Preprocesses valid retinal images (`380×380`, Ben Graham normalization + CLAHE).
   - Outputs ETDRS Grade (`0: No DR`, `1: Mild NPDR`, `2: Moderate NPDR`, `3: Severe NPDR`, `4: Proliferative DR`), confidence probability, lesion bounding regions (`xai_regions`), and spatial attention intensity maps.
4. **Dossier Transmission (`POST /api/patients/{id}/fundus`)**: Saves retinal metadata, confidence score, and detected XAI lesion regions to SQLite/Supabase for specialist review.

### Stage C — Tier 3: Specialist Ophthalmologist Verification & Patient Dispatch
1. **Multimodal Review (`DoctorReportEditor.jsx`)**: Ophthalmologist inspects the ASHA SHAP risk summary alongside the retinal scan, ETDRS Grade, Grad-CAM heatmap overlay, and toggleable **Lesion Bounding Boxes** (`lesionBoxes`).
2. **Clinical Sign-Off (`POST /api/patients/{id}/report`)**: Specialist confirms or overrides the AI severity grade, adds prescriptions/clinical observations/follow-up recall (`Recommended Action`), updates patient status (`Active`, `Under Treatment`, `Stable`, `Recovered`, `Critical`), and signs off with verified doctor identity (`Dr. Vivek Gayakwad`, NMC/MCI registration, Khandala Sub-District Civil Hospital).
3. **QR Code, PDF Export & Patient Notification (`POST /api/patients/{id}/notify`)**:
   - Generates a scannable QR code pointing to `https://visionxai.onrender.com/?report=<PATIENT_ID>`.
   - Enables structured PDF/print report generation and one-click WhatsApp (`wa.me`) / SMS dispatch.
4. **Public Access (`PublicReportView.jsx` & `GET /report/{id}`)**: Any patient or referring ASHA worker opening the QR/link views the verified diagnostic summary without needing staff credentials.

---

## 6. Executed Test Cases & QA Verification Summary

All automated backend/API/security/DB checks (`28/28`) were executed against an isolated SQLite database after the final code edit alongside a clean Vite production build (`npm run build`), complemented by live browser E2E tests on `http://127.0.0.1:8010`.

### A. Automated Backend, Database, Security & Concurrency Suite (`28/28 PASSED`)

| Test ID | Category | Test Case Description | Endpoint / Component Tested | Actual Result |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Availability | Backend health probe & ONNX readiness check | `GET /api/health`, `GET /api` | **PASS** — `HTTP 200` (`31.0ms` / `29.3ms`, `ONNX ready=True`) |
| **TC-02** | Availability | Production SPA root HTML serving | `GET /` | **PASS** — `HTTP 200` (`66.2ms`, `1479` bytes) |
| **TC-03** | Security / DB | Verify PBKDF2-SHA256 salted password hashes & hospital alignment | `backend/app/db.py` (`profiles`) | **PASS** — All 3 default tier accounts use salted PBKDF2-SHA256 |
| **TC-04** | Auth | Doctor login using email & 10-digit mobile number | `POST /api/auth/login` | **PASS** — Both returned `HTTP 200` |
| **TC-05** | Authorization | Cross-portal access block (ASHA credentials on Doctor portal) | `POST /api/auth/login` | **PASS** — Blocked with `HTTP 403` |
| **TC-06** | Security | Invalid password rejection & SQL injection auth bypass test | `POST /api/auth/login` | **PASS** — Both rejected (`HTTP 401`) |
| **TC-07** | Security | Registry validation rejects fake/SQLi council IDs | `POST /api/registry/verify` | **PASS** — Non-registered & SQLi payloads rejected |
| **TC-08** | Security | Static path traversal guard (`../../etc/passwd` / `.env` probe) | `serve_spa_frontend` | **PASS** — Guarded by `os.path.realpath`; serves safe SPA index |
| **TC-09** | AI / Stage 1 | XGBoost + TreeSHAP inference after startup warmup | `POST /api/predict/risk` | **PASS** — `HTTP 200` (`level=High`, `score=100.0`, `54.9ms`) |
| **TC-10** | Validation | Invalid clinical survey types/bounds rejection | `POST /api/predict/risk` | **PASS** — Rejected cleanly (`HTTP 422`) |
| **TC-11** | CRUD (Create/Read) | Patient registration & dossier retrieval | `POST /api/patients`, `GET /api/patients` | **PASS** — Created `VX-2026-DB67` (`HTTP 201`), fetched (`HTTP 200`) |
| **TC-12** | CRUD (Update) | Update hospital referral appointment slot | `PUT /api/patients/{id}/appointment` | **PASS** — Updated (`HTTP 200`) |
| **TC-13** | AI / Stage 2 | Valid DR retinal image inference (`dr_001.jpg`) | `POST /api/predict/dr` | **PASS** — `HTTP 200` (`Grade 2 Moderate NPDR`, `xai_regions=15`, `954.9ms`) |
| **TC-14** | AI / Stage 2 | Valid Normal retinal image screening & non-retinal rejection | `POST /api/predict/dr` | **PASS** — Normal processed (`309.5ms`); solid blue non-retinal image rejected (`HTTP 400`) |
| **TC-15** | Persistence | Persist fundus XAI regions & scan summary | `POST /api/patients/{id}/fundus`, `/fundus-data` | **PASS** — `HTTP 200`, `15` `xai_regions` stored |
| **TC-16** | Report / XSS | Save clinical report & verify HTML escaping on SSR view | `POST /api/patients/{id}/report`, `GET /report/{id}` | **PASS** — `HTTP 200`, XSS payloads escaped, `Dr. Vivek Gayakwad` shown |
| **TC-17** | Notification | Log patient SMS/WhatsApp dispatch record | `POST /api/patients/{id}/notify` | **PASS** — `HTTP 200` |
| **TC-18** | Concurrency | 10 simultaneous read requests under load | 10 concurrent `GET /api/patients` | **PASS** — `[200 x 10]` zero lock/SQLite failures |
| **TC-19** | CRUD (Delete) | Delete fundus scan & cascade-delete patient record | `DELETE /fundus`, `DELETE /api/patients/{id}` | **PASS** — `HTTP 200`, verified `0` orphan risk/report/notification rows |

### B. Live Browser End-to-End Verification (`http://127.0.0.1:8010`)

| Test ID | Scope Tested | Executed Actions & Expected Behavior | Observed Result |
| :--- | :--- | :--- | :--- |
| **UI-01** | Auth Guard & Modal Layout | Clicked logged-out Footer `"Tier 1 : ASHA Worker"`; inspected `Close dialog` vs tabs bounding boxes & Doctor email preset | **PASS** — Opens `AuthModal` (no auth bypass), no button overlap, `dr.vivek@visionxai.org` shown |
| **UI-02** | Tablet (`768×1024`) & Mobile (`375×812`) | Verified Hero `h1`, Navbar controls (`EN/मरा/हिं`), and responsive layout boundaries | **PASS** — Fits within `375px` and `768px` bounds without clipping or overlap |
| **UI-03** | ASHA i18n, Validation & Registration | Tested Marathi (`मरा`) & Hindi (`हिं`) switches, invalid Age (`200`) / HbA1c (`25`), and registered `QA Final Patient` (`148/95` BP) | **PASS** — Village label rendered `गाव / वॉर्ड पत्ता ( Khandala ) *`; inline error `Age must be between 1 and 120 years.`; `VX-2026-3C42` created (`POST /api/patients 201 Created`) |
| **UI-04** | Nurse Portal Fundus Scan & Light Mode | Logged in as Nurse for `VX-2026-3C42`, checked BP badge, uploaded `dr_001.jpg`, toggled Light Mode | **PASS** — BP badge showed `"Hypertensive"`; same-origin `POST /api/predict/dr 200 OK` returned `ETDRS Grade 2 — Moderate NPDR` (`93.9%`); Light Mode ETDRS card readable |
| **UI-05** | Doctor Grad-CAM Editor (Pre-`API_BASE` Pass 1) | Logged in as Doctor, inspected Grad-CAM viewer, generated QR report & opened Public Report | **PASS** — `0` `<input type="range">` (`heatmapIntensity` removed), `0` console/network errors, `DOMContentLoaded: 1474ms`, QR public report loaded |
| **DEP-01** | Production Deploy Probe | Checked `https://visionxai.onrender.com/api/health` and `/` | **PENDING RE-DEPLOY** — Returned `HTTP 503` ("service suspended by owner"); requires Render dashboard un-suspend + manual deploy of latest commit |

> **Retinal Sample Screening Note (`public/test_retinal_images/`)**: Tested across 10 sampled dataset images (5 `normal`, 5 `dr`): all 5 `dr` samples passed optical validation and classified as Grades `1–3` (`66.8%–100.0%`); among the 5 `normal` samples, `normal_003.jpg` & `normal_004.jpg` classified as Grade 0 (`19.1%` / `3.4%`), `normal_002` & `normal_005` were rejected by the strict optical validator (`valid: False`), and `normal_001.jpg` (annotated with `DME=1` macular edema in source metadata) classified as Grade 2 (`97.8%`).

---

## 7. Project Folder Directory

```text
Explainable-AI/
├── README.md                          # Complete project & QA documentation
├── Dockerfile                         # Multi-stage build (Node 20 Alpine -> Python 3.11 slim)
├── docker-compose.yml                 # Local containerized orchestration
├── render.yaml                        # Render.com web service + persistent disk spec
├── package.json                       # Frontend React/Vite/Tailwind dependencies
├── package-lock.json                  # Locked npm dependency tree
├── index.html                         # Root SPA HTML document
├── vite.config.js                     # Vite bundler & local API proxy config
├── tailwind.config.js                 # Tailwind theme colors & typography
├── postcss.config.js                  # PostCSS / Autoprefixer pipeline
├── .env.example                       # Environment variable template
├── .gitignore                         # Ignored runtime/secret artifacts (.env, node_modules, dist)
├── .dockerignore                      # Docker build exclusion patterns
│
├── src/                               # React 18 Frontend Application
│   ├── App.jsx                        # Portal routing, auth guards & layout composition
│   ├── main.jsx                       # React root mount
│   ├── index.css                      # Global Tailwind styles & theme variables
│   ├── components/
│   │   ├── Navbar.jsx                 # Header bar, EN/MR/HI switcher, theme & auth triggers
│   │   ├── Hero.jsx                   # Responsive 3-slide clinical mission carousel
│   │   ├── WorkflowSection.jsx        # 3-Tier workflow visual overview
│   │   ├── ExplainableAiSection.jsx   # Grad-CAM & SHAP explainability explainer
│   │   ├── Footer.jsx                 # Portal quick-links (auth-guarded) & protocol info
│   │   ├── AuthModal.jsx              # Role-locked Sign In / Sign Up & registry check UI
│   │   ├── WorkerProfileModal.jsx     # Logged-in healthcare worker profile details
│   │   ├── PublicReportView.jsx       # Unauthenticated QR / shareable clinical report page
│   │   ├── asha/
│   │   │   ├── AshaPortal.jsx         # Tier 1 navigation & workspace container
│   │   │   ├── AshaDashboard.jsx      # ASHA patient list, stats & referral status
│   │   │   └── AshaRegisterPatient.jsx# Doorstep survey form + XGBoost risk stratification
│   │   ├── nurse/
│   │   │   ├── NursePortal.jsx        # Tier 2 workspace container
│   │   │   ├── NurseDashboard.jsx     # Hospital queue, vitals & hypertensive triage flags
│   │   │   └── NurseFundusImaging.jsx # Fundus upload, DR ONNX inference & ETDRS viewer
│   │   └── doctor/
│   │       ├── DoctorPortal.jsx       # Tier 3 workspace container
│   │       ├── DoctorDashboard.jsx    # Specialist queue & patient clinical statuses
│   │       ├── DoctorAnalyticsSection.jsx # Clinic workload & severity metrics
│   │       ├── DoctorReportEditor.jsx # Grad-CAM overlay, lesion boxes & report sign-off
│   │       ├── ReportDownloadModal.jsx# Official clinical PDF/print preview & QR export
│   │       └── DoctorNotifyModal.jsx  # WhatsApp / SMS alert & public report link dispatch
│   ├── context/
│   │   ├── AuthContext.jsx            # Authenticated staff session & portal state
│   │   ├── PatientContext.jsx         # Patient dossier CRUD & AI state synchronization
│   │   ├── LanguageContext.jsx        # Active locale state (en / mr / hi)
│   │   └── ThemeContext.jsx           # Dark / Light mode persistence
│   └── lib/
│       ├── api.js                     # REST client, same-origin PROD base & public report URLs
│       ├── translations.js            # 389 synchronized EN / MR / HI translation keys
│       ├── aiEngine.js                # Frontend Grad-CAM overlay & lesion box rendering helpers
│       ├── qrcode.js                  # Pure JS scannable QR code generator
│       ├── maharashtraData.js         # District/taluka/PHC master directory
│       ├── retinaImages.js            # Test retinal sample manifest loader
│       ├── sampleData.js              # Fallback clinical reference data
│       ├── supabase.js                # Optional Supabase browser client
│       ├── verifiedRegistry.js        # Client registry lookup helpers
│       └── verifiedRegistryData.json  # Official council credential lookup dataset
│
├── backend/                           # FastAPI Backend & Inference Engine
│   ├── requirements.txt               # Python runtime dependencies
│   └── app/
│       ├── main.py                    # REST API, SSR HTML report, startup warmup & guards
│       ├── dr_engine.py               # 9-point optical validator, CLAHE/Ben Graham crop, ONNX
│       ├── db.py                      # SQLite schema, WAL mode, PBKDF2 auth & CRUD queries
│       └── verified_registries_data.py# Server-side NHM / INC / MCI registry records
│
├── database/                          # Database Schema & Local Store
│   ├── schema.sql                     # PostgreSQL / Supabase relational schema
│   └── visionxai.db                   # Persistent SQLite database
│
├── ai/                                # AI Training, Weights & Datasets
│   ├── train_asha_risk_model.py       # XGBoost + TreeSHAP training pipeline
│   ├── train_retinal_multidataset.py  # Multi-dataset retinal training & ONNX export script
│   ├── models/
│   │   ├── dr_model.onnx              # Production EfficientNet-B3 ONNX weights
│   │   ├── dr_model.pth               # PyTorch checkpoint
│   │   ├── risk_model.joblib          # Production XGBoost risk classifier
│   │   ├── risk_model.json            # XGBoost serialized booster
│   │   ├── clinical_risk_xgb.json     # Clinical XGBoost model config
│   │   ├── shap_explainer.joblib      # Serialized SHAP TreeExplainer
│   │   └── feature_columns.json       # Ordered 15-feature input schema
│   ├── datasets/
│   │   ├── tabular/
│   │   │   └── asha_risk_training_data.csv # Tabular clinical training data
│   │   └── retinal_images/
│   │       ├── normal/                # 50 Normal retinal fundus samples
│   │       ├── dr/                    # 50 Diabetic Retinopathy fundus samples
│   │       ├── metadata.csv           # Image annotations
│   │       └── README.md              # Retinal dataset documentation
│   └── notebooks/                     # GPU training & export notebooks
│       ├── VisionXAI_DR_Classifier_Kaggle.ipynb
│       ├── VisionXAI_MultiDataset_DR_Training.ipynb
│       ├── VisionXAI_OneClick_Pretrained_Export.ipynb
│       ├── VisionXAI_Retinal_DR_Training.ipynb
│       ├── VisionXAI_SOTA_Colab_Training.ipynb
│       └── VisionXAI_UNet_Lesion_Segmentation.ipynb
│
└── public/
    └── test_retinal_images/           # Web-accessible normal & DR sample images for QA testing
```

---

## 8. Quickstart & Production Deployment

### Local Development
```bash
# 1. Clone repository
git clone https://github.com/Vivekshil-Gayakwad/visionxai.git
cd visionxai

# 2. Frontend setup (Terminal 1)
npm install
npm run dev          # http://localhost:5173

# 3. Backend setup (Terminal 2)
pip install -r backend/requirements.txt
python -m uvicorn app.main:app --app-dir backend --reload --port 8000
# API Docs: http://127.0.0.1:8000/docs
```

### Single-Command Production Build (Serving Built SPA from FastAPI)
```bash
npm run build
python -m uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000
```

### Docker & Render Deployment
```bash
docker build -t visionxai .
docker run -d -p 8000:8000 -e PORT=8000 --name visionxai-app visionxai
```
1. Push changes to `main` on GitHub.
2. In the [Render Dashboard](https://dashboard.render.com), select the `visionxai` web service (configured via `render.yaml` & `Dockerfile`), un-suspend if paused, and click **Manual Deploy → Deploy latest commit**.

---

## 9. References

1. **ETDRS Severity Scale**: Early Treatment Diabetic Retinopathy Study Research Group, *"Grading diabetic retinopathy from stereoscopic color fundus photographs—an extension of the modified Airlie House classification (ETDRS Report Number 10)"*, Ophthalmology, 1991.
2. **EfficientNet Architecture**: Mingxing Tan & Quoc V. Le, *"EfficientNet: Rethinking Model Scaling for Convolutional Neural Networks"*, ICML, 2019. ([arXiv:1905.11946](https://arxiv.org/abs/1905.11946))
3. **Grad-CAM Visual Explanations**: Ramprasaath R. Selvaraju et al., *"Grad-CAM: Visual Explanations from Deep Networks via Gradient-based Localization"*, IEEE ICCV, 2017. ([arXiv:1610.02391](https://arxiv.org/abs/1610.02391))
4. **SHAP / TreeExplainer**: Scott M. Lundberg & Su-In Lee, *"A Unified Approach to Interpreting Model Predictions"* (NeurIPS 2017) & *"From local explanations to global understanding with explainable AI for trees"* (Nature Machine Intelligence, 2020).
5. **XGBoost Classifier**: Tianqi Chen & Carlos Guestrin, *"XGBoost: A Scalable Tree Boosting System"*, ACM SIGKDD, 2016. ([arXiv:1603.02754](https://arxiv.org/abs/1603.02754))
6. **Ben Graham Retinal Preprocessing**: Ben Graham, *"Kaggle Diabetic Retinopathy Detection competition report"*, University of Warwick, 2015.
7. **Clinical Fundus Datasets**:
   - **APTOS 2019 Blindness Detection** — Aravind Eye Hospital, India (Kaggle).
   - **IDRiD (Indian Diabetic Retinopathy Image Dataset)** — Shri Guru Gobind Singhji Institute of Engineering & Technology, Nanded, Maharashtra, India (IEEE DataPort).
   - **Messidor-2** — ADCIS & French Ministry of Research / Defense.
   - **Translational Visual Health Laboratory** — Open-Access OCT & Eye Fundus Dataset (50 Normal + 50 DR evaluation images).
8. **Healthcare & AI Frameworks**: FastAPI ([fastapi.tiangolo.com](https://fastapi.tiangolo.com/)), ONNX Runtime ([onnxruntime.ai](https://onnxruntime.ai/)), React 18 ([react.dev](https://react.dev/)), National Health Mission (NHM) ASHA & National Programme for Control of Blindness & Visual Impairment (NPCB&VI) clinical triage principles.
