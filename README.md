# AgriMind AI — Crop Disease, Pest & Nutrient Investigation

AgriMind AI is an offline-first **multi-agent investigation workspace**, not a chatbot. Farmers and advisors enter crop and growth details, symptom descriptions, up to five crop photos, soil measurements, and local weather context. A LangGraph investigation graph structures the reported symptoms, fans out to four parallel evidence agents, ranks three provisional hypotheses, and prepares an agronomist packet whenever confidence is below 65% or strong investigation tracks conflict.

> **Decision support only.** The bundled knowledge base and nutrient thresholds are educational screening examples, not locally validated recommendations. Offline image uploads are validated and summarized as metadata; without a vision model, the application does not interpret image contents. It does not prescribe pesticides or fertilizer rates.

## Architecture

```text
CropHealthAI/
├── app/                              Next.js App Router and global styles
├── components/                       Investigation intake, trace, charts and reports
├── lib/                              Frontend contracts and localization
├── public/                           Static assets
├── package.json                      Next.js scripts and dependencies
├── services/api/
│   ├── agents/                       Observation, disease, pest, soil, environment,
│   │                                 supervisor, and escalation agents
│   ├── tools/                        Local KB retrieval and soil/weather screening
│   ├── schemas.py                    Strict Pydantic v2 request/result contracts
│   ├── graph.py                      Parallel LangGraph orchestration and SSE traces
│   └── main.py                       FastAPI health, presets, and investigation APIs
├── data/agri_kb/                     Curated offline crop-health knowledge
├── data/sample_cases.json            Nitrogen, blight, and ambiguous presets
├── requirements.txt                  Python backend/test dependencies
└── README.md
```

### Investigation flow

```mermaid
flowchart TD
  A[Crop, symptoms, photo metadata, soil & weather] --> B[Observation agent]
  B --> C[Disease agent]
  B --> D[Pest agent]
  B --> E[Soil & nutrient agent]
  B --> F[Environmental agent]
  C --> G[Supervisor / ranked hypotheses]
  D --> G
  E --> G
  F --> G
  G --> H{Top confidence below 65% or strong conflicting signals?}
  H -->|Yes| I[Expert escalation packet]
  H -->|No| J[Recommended next field checks]
  I --> K[Report / printable ticket]
  J --> K
```

The four evidence nodes branch from the observation node and join at the supervisor. `POST /api/investigations/stream` emits Server-Sent Events as the graph progresses. `POST /api/investigations` returns the same final result without streaming.

## English and Hindi interface

Use the **EN / हिंदी** control in the navigation to switch the interface language. Navigation, intake labels, investigation statuses, dashboard text, and report headings are translated; farmer-entered descriptions and agent-generated evidence remain in their original language. Scientific names may also remain in English. The header displays the visitor’s local time, and the landing page and dashboard greetings adjust to the visitor’s local time of day. Language selection applies for the current page session.

## Deploy the frontend to GitHub Pages

The repository includes a GitHub Actions workflow that exports the Next.js frontend as a static site under `/Crop-health-ai` and deploys it to GitHub Pages whenever `main` is updated. In the GitHub repository, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. Then push the complete project, including the root-level Next.js files and `.github/workflows/deploy-pages.yml`, to the `main` branch.

If the repository contains only this README, GitHub Pages will render the README instead of the application; the app source and deployment workflow must also be present in the repository. GitHub Pages hosts only static files, not the FastAPI backend. To run investigations on the published site, deploy the API separately, add its public URL as the repository Actions variable `NEXT_PUBLIC_API_BASE_URL`, and allow the Pages origin in the API's `ALLOWED_ORIGINS`. Without a hosted API, the frontend will still load, but sample-case and investigation requests will be unavailable.

## Requirements

- Python **3.11+**
- Node.js **20.9+** and npm
- VS Code (Python and JavaScript/TypeScript extensions recommended)
- Internet access only to install dependencies; the app itself runs offline

## Run locally in VS Code

Open `CropHealthAI` in VS Code. Run each service in its own integrated PowerShell terminal.

### 1. Backend terminal

```powershell
cd C:\Users\userrr\Documents\SmartAttend\CropHealthAI
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
Copy-Item services\api\.env.example .env
python -m uvicorn services.api.main:app --reload --host 127.0.0.1 --port 8000 --env-file .env
```

If PowerShell blocks activation, run `.\.venv\Scripts\python.exe -m pip install -r requirements.txt`, then start Uvicorn with `.\.venv\Scripts\python.exe -m uvicorn services.api.main:app --reload --host 127.0.0.1 --port 8000 --env-file .env`.

Verify `http://127.0.0.1:8000/api/health`. Interactive API documentation is at `http://127.0.0.1:8000/docs`.

### 2. Frontend terminal

```powershell
cd C:\Users\userrr\Documents\SmartAttend\CropHealthAI
Copy-Item .env.local.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`. `NEXT_PUBLIC_API_BASE_URL` in `.env.local` defaults to `http://127.0.0.1:8000`; the backend allows the local Next.js origin via `ALLOWED_ORIGINS`.

### 3. Checks

Backend unit and integration tests:

```powershell
cd C:\Users\userrr\Documents\SmartAttend\CropHealthAI
.\.venv\Scripts\python.exe -m pytest services\api\tests -q
```

Frontend typecheck and production build:

```powershell
cd C:\Users\userrr\Documents\SmartAttend\CropHealthAI
npm run typecheck
npm run build
```

## Use sample cases

The three presets are served from `GET /api/sample-cases`:

1. **Nitrogen deficiency:** older-leaf yellowing and a low reported nitrogen value.
2. **Fungal leaf blight:** lesion descriptions with humid, rainy context.
3. **Ambiguous case:** deliberately weak evidence that demonstrates the escalation packet.

Presets are synthetic teaching examples. They should not be interpreted as crop-specific treatment advice.

## AI, vision, and weather provider integration hooks

The API environment template is `services/api/.env.example`. It includes `LLM_API_KEY`, `LLM_MODEL`, `LLM_BASE_URL`, `VISION_API_KEY`, and `WEATHER_API_KEY`. In this deliverable, the investigation pipeline deliberately runs through deterministic offline rules and local reference data; those API keys are **reserved integration hooks and are not yet consumed**. This keeps the complete sample workflow runnable without keys, network calls, or API charges. Do not set a key and assume it changes results until a provider adapter is explicitly implemented and tested.

The upload endpoint accepts up to five JPEG, PNG, or WebP files, each up to 10 MB (40 megapixels). It validates file contents and dimensions, computes a digest, and returns metadata to the observation agent. It does not persist images or call a vision API in offline mode.

## API contracts

`InvestigationRequest` rejects unknown fields and constrains crop/symptom lengths, soil pH/EC/NPK ranges, weather ranges, and image metadata.

- `GET /api/health` — service/version and offline mode.
- `GET /api/sample-cases` — the three reproducible demo investigations.
- `POST /api/investigations/stream` — multipart form fields: `payload` (JSON-encoded `InvestigationRequest`) and up to five repeated `photos` files; returns `text/event-stream` `trace`, `result`, or `error` events. The legacy singular `photo` field is also accepted.
- `POST /api/investigations` — same multipart input; returns an `InvestigationResult` JSON object.

## Confidence and safety notes

Confidence values are heuristic scores derived from submitted keywords, measurement screens, and local KB matches. They are **not statistically calibrated probabilities**. A confidence under 65% automatically creates an escalation packet. Two or more independent disease/pest/nutrient/environment tracks scoring at least 68% also trigger escalation. The UI shows both support and uncertainty for each ranked hypothesis.

Do not use this prototype to make pesticide or fertilizer application decisions. Confirm uncertain cases with a qualified local agronomist, diagnostic laboratory, or locally validated advisory service. Soil thresholds need calibration for crop, stage, units, and regional testing protocols.

## Screenshots for a project demonstration

Run the app and capture genuine screenshots of the blank workspace, each sample case, the live agent trace/results, and the escalation modal. Save them in a `docs/screenshots/` folder if you add report documentation. No fabricated application screenshots are included.
