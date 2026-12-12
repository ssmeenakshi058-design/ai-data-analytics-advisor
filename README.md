# AI-Powered Data Analytics Advisor

A production-ready web application that lets users upload CSV, XLS, and XLSX datasets for automatic full-dataset statistical profiling, interactive data visualization, and live server-side Google Gemini AI recommendations covering preprocessing, analytical objectives, ranked machine learning algorithms, statistical techniques, and executive business insights.

## Features

- **CSV, XLS & XLSX Dataset Upload**: Parses all rows, columns, and multi-sheet Excel workbooks client-side (up to 50 MB) with an interactive, searchable, paginated preview table.
- **Automatic Full-Dataset Profiling**: Detects numerical, categorical, date, text, boolean, and mixed data types; calculates completeness, missing percentages, exact duplicate rows, quartiles, skewness, IQR outliers, Pearson correlations, and a structured Data Quality Report across 100% of rows.
- **Live Gemini AI Advisory (Server-Side)**: Vercel-compatible serverless API route (`POST /api/analyze`) sends only the sanitized statistical profile and a bounded 12-row representative sample to Google Gemini for dynamic, dataset-specific recommendations:
  - Tailored Data Preprocessing & Cleaning Roadmap
  - Supervised & Unsupervised Analytical Objectives with mapped Target and Input Variables
  - Dynamically Ranked Machine Learning Algorithms with Best Algorithm Highlighting (never inventing model accuracy scores)
  - Recommended Statistical & Analytical Techniques
  - Executive Business Insights, Actionable Steps, Outcomes & Governance Risks
- **Interactive Dashboard & Executive Report Export**: Responsive navy, white, and teal dashboard with interactive Recharts visualizations, filterable profiling tables, reset/upload-new controls, and one-click standalone HTML report downloads.
- **Built-in Protection & Security**: Server-only `GEMINI_API_KEY`, prompt-injection data isolation (`<UNTRUSTED_DATASET_DATA>` boundaries), 512 KB profile payload cap, and per-IP sliding-window rate limiting (`10 requests / 15 minutes` by default).

## Architecture

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, PapaParse, SheetJS (`xlsx`), Lucide Icons.
- **Vercel Serverless API**:
  - `api/analyze.ts` — `POST /api/analyze` (validates payload, enforces rate limits, calls Gemini API securely)
  - `api/health.ts` — `GET /api/health` (verifies service readiness and configuration)
  - `api/_lib/geminiAdvisor.ts` — Shared Gemini SDK client, prompt-injection safeguards, and strict JSON schema
  - `api/_lib/rateLimit.ts` — Shared per-IP sliding-window rate limiter
- **Local Full-Stack Server**: `server.ts` mounts the exact same `api/` handlers alongside Vite middleware for local development (`npm run dev`) or standalone Node hosting (`npm start`).

## Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and set your Gemini API key:
   ```bash
   cp .env.example .env
   ```
   Edit `.env`:
   ```env
   GEMINI_API_KEY=your_google_gemini_api_key
   ```

3. **Start the local development server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

4. **Type-check and build for production**
   ```bash
   npm run lint
   npm run build
   ```

## Deploying to GitHub and Vercel

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Deploy AI-Powered Data Analytics Advisor"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
   `.gitignore` automatically excludes `.env`, `.env.*`, `node_modules/`, `dist/`, and `.vercel/`, so API keys are never committed to GitHub.

2. **Import into Vercel**
   - Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
   - Vercel automatically detects `vercel.json` (`framework: vite`, `buildCommand: npm run build`, `outputDirectory: dist`, and Serverless Functions in `/api`).

3. **Set Environment Variables in Vercel**
   In **Project Settings → Environment Variables**, add:
   | Name | Required | Default | Description |
   | --- | --- | --- | --- |
   | `GEMINI_API_KEY` | Yes | — | Your Google Gemini API key (kept strictly server-side) |
   | `GEMINI_MODEL` | No | `gemini-4-hydrogen` | Optional override for the Gemini model ID |
   | `RATE_LIMIT_MAX_REQUESTS` | No | `10` | Max `/api/analyze` calls per IP per window |
   | `RATE_LIMIT_WINDOW_MS` | No | `900000` | Rate-limit window duration in milliseconds (15 min) |

4. **Deploy**
   Click **Deploy**. Users can access the deployed Vercel URL directly in any browser with no Google AI Studio login required.

## Note on Model Execution

This application is an analytical profiling and advisory platform. It computes exact descriptive statistics and quality diagnostics on the uploaded dataset and generates tailored ML/statistical guidance via Gemini without training or executing predictive models.
