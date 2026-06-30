# TenderOps AI 🏢🤖

TenderOps AI is a human-in-the-loop multi-agent workflow platform for commercial building operators to manage the tendering process from scope definition to contract award and invoice payment validation.

The platform coordinates specialized AI agents using a state-machine orchestration engine, standardizing bid evaluation, prequalifying vendors, detecting contract risks, and flagging payment anomalies.

> [!IMPORTANT]
> **Safety and Compliance Control**: TenderOps AI does not make autonomous decisions. Critical steps (shortlist selections, tender awards, contract signings, and payment approvals) are gated behind human-in-the-loop confirmation nodes in the workflow graph.

---

## Technical Stack

*   **Backend**: Python, FastAPI
*   **Database**: SQLAlchemy ORM (configured for SQLite locally, fully compatible with PostgreSQL)
*   **Agent Orchestration**: Modular state-machine graph workflow
*   **LLM Integration**: OpenAI-compatible client (with built-in rule-based mockup fallbacks for offline demo running)
*   **Frontend**: React (Vite), custom dark-mode design system with inline visual elements

---

## Directory Structure

```text
tenderops-ai/
    backend/
        agents/              # AI Agents (Base class, prompts module, and 6 specialized agents)
        database/            # SQLAlchemy database sessions and connection code
        models/              # SQLAlchemy DB models & Pydantic validation schemas
        routes/              # FastAPI blueprints (auth, bids, contracts, payments, projects, workflow)
        services/            # Security utilities (RBAC, prompt injection, PII sanitization)
        workflows/           # State machine graph orchestration engine
        uploads/             # Local upload folders for bids and invoices
        main.py              # Application entry point
        seed.py              # Database seeder script
    frontend/                # React (Vite) UI source files
    tests/                   # Pytest automation test suite
    README.md                # System documentation
```

---

## Installation & Setup

### Prerequisites
*   Node.js (v18+)
*   Python (v3.9+)

### 1. Backend Setup

1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```
2.  Create and activate a virtual environment:
    ```bash
    python -m venv venv
    # On Windows (PowerShell):
    .\venv\Scripts\Activate.ps1
    # On Linux/macOS:
    source venv/bin/activate
    ```
3.  Install python dependencies:
    ```bash
    pip install fastapi uvicorn sqlalchemy passlib bcrypt python-jose[cryptography] python-multipart openai pytest requests httpx
    ```
4.  *(Optional)* Configure your OpenAI API key if you want real LLM responses (otherwise, the system defaults to smart rule-based mock responses for out-of-the-box demoing):
    ```bash
    # On Windows:
    $env:OPENAI_API_KEY="your-api-key-here"
    # On Linux/macOS:
    export OPENAI_API_KEY="your-api-key-here"
    ```
5.  Seed the database with default users and vendors:
    ```bash
    python -m backend.database.seed
    ```
6.  Start the FastAPI backend server:
    ```bash
    python -m backend.main
    ```
    The API will be available at `http://localhost:8000`. You can inspect documentation at `http://localhost:8000/docs`.

### 2. Frontend Setup

1.  Navigate to the frontend directory:
    ```bash
    cd frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Launch the development server:
    ```bash
    npm run dev
    ```
    Open `http://localhost:5173` in your browser.

### 3. Running Automated Tests

Run the backend pytest suite to verify auth, security, and workflow engine rules:
```bash
pytest
```

---

## Agent Workflow Walkthrough

TenderOps AI executes the tendering process in a step-by-step graph:

```text
[START]
   │
   ▼
[Intake Agent] ──► [Prequal Agent]
                        │
                        ▼
            [HUMAN SHORTLIST GATE] (Operator approves shortlist)
                        │
                        ▼
                 [Tender Pack Agent]
                        │
                        ▼
                [Receive Bid Files]
                        │
                        ▼
                 [Bid Eval Agent]
                        │
                        ▼
             [HUMAN AWARD DECISION] (Manager selects winner)
                        │
                        ▼
               [Negotiation Agent]
                        │
                        ▼
            [HUMAN CONTRACT SIGN-OFF] (Manager signs contract)
                        │
                        ▼
                 [Contract Awarded]
                        │
                        ▼
             [Payment Validation Agent] ──► [END]
```

### Walkthrough Steps:

1.  **Sign In**: Log in to the dashboard using a demo user:
    *   **Operator**: `operator@tenderops.ai` / `operator123`
    *   **Manager**: `manager@tenderops.ai` / `manager123`
2.  **Scope Intake**: Create a new project. Submit raw notes (e.g. HVAC chiller room repair). The **Intake Agent** parses the text, formats a structured scope, and lists missing clarifications.
3.  **Vendor Prequalification**: The **Prequalification Agent** scans all vendors in the DB, verifies licenses and insurances, and rejects non-compliant entities (e.g., *Fly-By-Night Roofing* with expired license).
4.  **Shortlist Selection**: The operator reviews the prequalification justifications and checkboxes compliant vendors to invite them to tender.
5.  **Tender Package**: The **Tender Pack Agent** generates a standard Invitation to Tender (ITT) and submission template.
6.  **Upload Bids**: Under the ITT view, click **Autofill Shortlisted Vendor Bids** to simulate bid submissions (price, timeline, warranty, exclusions) for all shortlisted vendors.
7.  **Bid Evaluation**: Click **Trigger AI Bid Evaluation**. The **Bid Eval Agent** extracts terms, compares them to budget/scope, flags risks (e.g. price over budget, critical exclusions), and scores them.
8.  **Award Bid**: The Manager reviews the comparison matrix and awards the contract to the preferred bidder.
9.  **Contract Negotiation**: The **Negotiation Agent** reviews the bid and generates risk reports and savings opportunities (e.g., negotiating delay penalties, modifying exclusions).
10. **Sign Contract**: The manager approves the negotiations and signs the contract, creating payment milestone schedules (Mobilization, Mid-point, Final).
11. **Payment Audit**: Under the Payment panel, select a milestone (e.g. *Mobilization Milestone*) and submit a payment invoice:
    *   If you type an amount matching the schedule (e.g., 30% of contract), the **Payment Validation Agent** audits and approves it (`🟢 VALIDATED`).
    *   If you select an unapproved milestone, enter an overbilling amount, or type unapproved surcharges (e.g., "processing convenience surcharge fee: $1,200"), the agent flags an anomaly (`🔴 ANOMALY DETECTED`) and reports the reasons.
12. **Payout Approval**: The manager reviews findings and clicks **Approve** or **Reject** to process payouts.
