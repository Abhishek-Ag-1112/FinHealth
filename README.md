# MSME FinHealth 🚀
### *AI-Powered Explainable Credit Health Score Platform for Indian MSMEs*

---

[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![Next.js](https://img.shields.io/badge/next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![XGBoost](https://img.shields.io/badge/XGBoost-12A5E2?style=for-the-badge&logo=xgboost&logoColor=white)](https://xgboost.readthedocs.io/)
[![Anthropic Claude](https://img.shields.io/badge/Claude_AI-D97706?style=for-the-badge&logo=anthropic&logoColor=white)](https://www.anthropic.com/)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)

**MSME FinHealth** is a secure, privacy-first, and explainable AI credit health platform. It is designed to bridge the massive credit under-penetration gap for Micro, Small, and Medium Enterprises (MSMEs) in India. By integrating alternative data streams (GST filings, UPI transactions, EPFO records, and Bank statements) under a strict consent-based framework, it calculates a robust composite score (300-900). 

Unlike traditional credit scoring methods that act as a "black box," MSME FinHealth leverages **XGBoost** for precise default risk assessment, explains the decisions mathematically using **SHAP values**, and translates these complex analytics into plain-English, actionable advice using **Claude AI**. Furthermore, it enables secure, cryptographic offline verification of credit scores and provides a dedicated portal for verified lender underwriting.

---

## 📖 Table of Contents
1. [Core Features Overview](#-core-features-overview)
2. [System Architecture](#-system-architecture)
3. [Tech Stack](#-tech-stack)
4. [Folder Directory Layout](#-folder-directory-layout)
5. [Database Migrations & Setup](#-database-migrations--setup)
6. [Local Environment Setup](#-local-environment-setup)
   - [Backend Setup](#1-backend-setup)
   - [Frontend Setup](#2-frontend-setup)
7. [🌐 Production Deployment Guide](#-production-deployment-guide)
   - [Backend Deployment (Render/AWS/Cloud Run)](#backend-deployment)
   - [Frontend Deployment (Vercel)](#frontend-deployment)
   - [Production Database Hardening](#supabase-production-hardening)

---

## 🌟 Core Features Overview

### 1. 🛡️ JWT & 2FA (TOTP) Security Setup
* Multi-Factor Authentication (MFA) utilizing Time-based One-time Password (TOTP) algorithms (compatible with Google Authenticator).
* Dual roles: `MSME_OWNER` and `LOAN_OFFICER` are strictly checked at the API level via custom FastAPI dependencies.

### 2. 📋 Granular Consent Registry Center
* Compliance with the RBI Account Aggregator (AA) framework.
* MSMEs can view, grant, and revoke individual API consent lines (ACTIVE, REVOKED, EXPIRED states) for Bank Statement (AA), GSTIN, UPI merchant logs, and EPFO logs.

### 3. 🤖 Explainable ML Scoring Engine
* **XGBoost Classifier:** Computes default probability based on 10 cash-flow, compliance, and payroll features.
* **SHAP (SHapley Additive exPlanations):** Computes exact mathematical weights representing how much each metric positively (reduces default risk) or negatively impacts the score.

### 4. 🧠 Claude AI Financial Advisor
* Anthropic Claude AI translates complex SHAP vectors and financial sub-scores into an encouraging, plain-English report detailing business strengths and specific, actionable improvement steps.

### 5. 📄 Verifiable Cryptographic "Credit Passport" (PDF)
* MSME owners can export a cryptographically signed PDF statement containing their credit health score.
* The PDF features an embedded QR code carrying a JSON token signed with the server's private key via HMAC-SHA256.
* **Validator Portal:** A public, authentication-free page `/verify-passport?token=<token>` verifies the PDF's cryptographic signature on-the-fly and displays the authenticated metrics. No database query is made, guaranteeing high throughput and resistance to tampering.

### 6. 💼 Secured Lender Underwriting Console (B2B Flow)
* Verified `LOAN_OFFICER` users get access to a dedicated dashboard `/lender-dashboard`.
* Lists all MSMEs that have opted to "Share Profile".
* **Checklist Document Uploader:** Dedicated, stacked upload cards for Bank Statements, GST Returns, and EPFO Challans with real-time green `Parsed` verification checkmarks.
* **Manual Risk Calculator:** Allows risk officers to perform credit checks for walk-in or offline clients by either inputting metrics manually or uploading files to extract features.
* Allows loan officers to inspect profile documents, view real-time radar charts and SHAP explainability grids, read Claude AI commentary, and instantly approve or decline capital applications.

### 7. 📉 Interactive Score Simulator (Sandbox)
* A sandbox for MSMEs to model how operational changes (such as increasing UPI transaction counts or decreasing EMI ratios) affect their creditworthiness scores in real-time.

### 8. 🏦 Bank Loan Matchmaker
* Maps computed scores and risk bands (Low Risk to Very High Risk) to available bank lending products, facilitating instant match-making.

### 9. 👥 Peer Benchmarking Index
* Renders comparative indicators showing where the business stands relative to similar vertical averages and platform averages.

### 10. 🔒 Immutable Audit Trails
* PostgreSQL/Supabase trigger-enforced logs prevent retroactive manipulation of security events, data sync, or computed scores.

---

## 🏗️ System Architecture

```mermaid
graph TD
    %% Frontend Components
    A[Next.js Frontend] -->|Auth & Consent Requests| B(FastAPI Backend)
    A -->|Verify Passport Token| B
    A -->|Lender Review Requests| B

    %% Security & Auth
    B -->|TOTP Verify & JWT| Sec[pyotp & Jose Cryptography]
    B -->|PII Encryption/Decryption| Enc[Fernet Symmetric Crypto]

    %% External Data Streams
    B -->|Fetch Consent Streams| AA[Account Aggregator API]
    B -->|Compliance History| GST[GSTIN API]
    B -->|Merchant Volume| UPI[UPI Gateway logs]
    B -->|Employee Stability| EPFO[EPFO Registry]

    %% ML Engine
    AA & GST & UPI & EPFO -->|Feature Vector| ML[XGBoost Classifier]
    ML -->|Default Probability| SHAP[SHAP Explainability Engine]
    SHAP -->|Feature Contributions| LLM[Claude AI / OpenRouter API]
    LLM -->|Plain-English Report| ScoreRes[Score & Action Plan Engine]

    %% Storage & Audit
    ScoreRes -->|Immutable Insert| DB[(Supabase/PostgreSQL)]
    B -->|Write System Event| Audit[Postgres Trigger / Audit Log]
    Audit --> DB

    %% Cryptographic Passport Export
    B -->|HMAC Sign & ReportLab| PDF[Verifiable PDF + QR Code]
```

---

## 🛠️ Tech Stack

* **Backend:** FastAPI (Python), XGBoost, Scikit-Learn, SHAP, ReportLab (PDF), QRCode (Python-qrcode), PyOTP, Cryptography (Fernet).
* **Frontend:** Next.js (React), TailwindCSS, Recharts (visualizations), Lucide React (icons), Axios (API client), TypeScript.
* **Database:** Supabase / PostgreSQL.

---

## 📁 Folder Directory Layout

```text
idbe-hackathon/
├── backend/
│   ├── app/
│   │   ├── ml/                 # Pickled ML Model & Explainer
│   │   ├── models/             # Database Schemas & Audit definitions
│   │   ├── routers/            # API Endpoints (Auth, Consent, MSME, Score)
│   │   ├── schemas/            # Pydantic validation structures
│   │   ├── services/           # ML logic, Claude integration, Cryptographic Passport
│   │   └── main.py             # App initialization & CORS config
│   ├── migrations/             # SQL setup script with immutable triggers
│   └── requirements.txt        # Python backend dependencies
└── frontend/
    ├── src/
    │   ├── app/                # Next.js Pages (Dashboard, Lender, Validator)
    │   ├── components/         # Reusable UI (HealthCard, SecurityControls)
    │   └── lib/                # API client connection utilities & Auth state
    └── package.json            # React/Next.js dependencies
```

---

## 🗄️ Database Migrations & Setup

1. Create a database instance on **Supabase** (or any Postgres instance).
2. Go to the **SQL Editor** in your Supabase project dashboard.
3. Open and execute the SQL script located in [`backend/migrations/001_initial_schema.sql`](file:///d:/All%20Project/idbe%20hackathon/backend/migrations/001_initial_schema.sql).
4. Run the following additional query in the SQL Editor to update your active schema:
   ```sql
   ALTER TABLE msme_profiles ADD COLUMN IF NOT EXISTS is_shared BOOLEAN NOT NULL DEFAULT FALSE;
   ```

---

## 🚀 Local Environment Setup

### 1. Backend Setup
1. Open your terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # On Windows (PowerShell):
   .\venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install the dependencies:
   ```bash
   pip install -r requirements.txt
   ```
   *Note: To enable cryptographically signed PDF generation and content-based text document parsing, execute:*
   ```bash
   pip install reportlab qrcode pypdf
   ```
4. Copy the environment configuration file:
   ```bash
   cp .env.example .env
   ```
5. Open `.env` and fill in your credentials:
   ```env
   SUPABASE_URL="https://your-project-ref.supabase.co"
   SUPABASE_KEY="your-supabase-anon-key"
   SUPABASE_SERVICE_KEY="your-supabase-service-role-key"
   JWT_SECRET="generate-a-secure-secret-key"
   ENCRYPTION_KEY="run python -c 'from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())'"
   OPENROUTER_API_KEY="your-openrouter-anthropic-key"
   OPENROUTER_MODEL="anthropic/claude-3-haiku"
   FRONTEND_ORIGIN="http://localhost:3000"
   ```
6. Start the FastAPI development server:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```

### 2. Frontend Setup
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install the required Node modules:
   ```bash
   npm install
   ```
3. Create a local environment variables file:
   ```bash
   cp .env.example .env.local
   ```
4. Confirm `.env.local` points to your backend:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8000
   ```
5. Spin up the Next.js local server:
   ```bash
   npm run dev
   ```
6. Access the application in your browser at `http://localhost:3000`.

---

## 🧪 Mock Data & Document Parsing Verification

To test the **Lender Underwriting Console Document Uploader** without typing manual inputs, a automated file generator has been provided.

1. **Generate the Test Documents:**
   From the project root folder, execute:
   ```bash
   python generate_test_files.py
   ```
   *(This creates a `test_documents/` folder in your workspace containing mock statement files.)*

2. **Testing OCR PDF & Text Log Parsers:**
   In your browser, log in as a `LOAN_OFFICER`, navigate to the **Score Calculator** sidebar, and upload these files:
   * **`real_bank_statement.csv`:** Parses actual transactions, sums credits to calculate revenue, extracts unique UPI payer handles, maps recurring EMI debits, and computes average balances.
   * **`real_gst_filings.json`:** Parses raw tax filing JSON returns to compute taxable sales totals and GST compliance rates (83.33%).
   * **`gst_return_prime.pdf`:** Extracts GSTR-3B filing text directly from the PDF pages, parsing Sales Revenue and Compliance Rate (98%) without dummy filename checks.
   * **`epfo_challan_12_employees.txt`:** Parses the standard government `#~#` delimited EPFO payroll log structure, counting exactly 12 employees.
   * **`hdfc_bad_credit.pdf`:** Scans text content for risky balance thresholds and outputs a high-risk borrower profile.

---

## 🌐 Production Deployment Guide

### Backend Deployment

The backend is built as a stateless ASGI application and can be deployed to any cloud provider supporting Python (e.g., Render, AWS Elastic Beanstalk, Google Cloud Run).

#### Option A: Docker Deployment (Recommended)
1. Build the Docker container:
   ```dockerfile
   FROM python:3.11-slim
   WORKDIR /app
   RUN apt-get update && apt-get install -y gcc python3-dev && rm -rf /var/lib/apt/lists/*
   COPY requirements.txt .
   RUN pip install --no-cache-dir -r requirements.txt reportlab qrcode
   COPY . .
   EXPOSE 8000
   CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
   ```
2. Deploy the container image to AWS ECS or Google Cloud Run, binding port `8000`.

#### Option B: PaaS (Render / Railway)
1. Link your repository.
2. Set Build Command: `pip install -r requirements.txt && pip install reportlab qrcode`
3. Set Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Define all backend `.env` variables under **Environment Variables** in the service dashboard.

---

### Frontend Deployment

The Next.js frontend can be deployed easily to **Vercel** or any static hosting platform.

#### Deploying on Vercel:
1. Push your frontend code to GitHub/GitLab.
2. Link your repository in Vercel.
3. Select **Next.js** as the framework preset.
4. Add the environment variable:
   - `NEXT_PUBLIC_API_URL`: Your live backend service URL (e.g. `https://your-backend.onrender.com`).
5. Click **Deploy**.

---

### Supabase Production Hardening

Before showing your project to judges or deploying to production, follow these steps to secure Supabase:
1. **Enable SSL:** Ensure SSL is enforced on all connections.
2. **Review RLS Policies:** Ensure Row-Level Security (RLS) policies are active on `msme_profiles`, `health_scores`, and `consent_records`. Direct client requests via `anon_key` should only read authorized records based on `auth.uid()`.
3. **Disable Service Key Exposure:** Never include your `SUPABASE_SERVICE_KEY` in the frontend client build. Keep it locked strictly in the backend `.env` variables.
4. **Setup Database Backups:** Configure weekly or daily backups in the Supabase console.
"# FinHealth" 
