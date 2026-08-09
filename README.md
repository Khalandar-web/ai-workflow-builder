# AI Agent Workflow Builder

A full-stack mini-n8n for chaining AI agent steps, built on **nhost + Hasura + PostgreSQL + GraphQL + Next.js**.

![License](https://img.shields.io/badge/license-MIT-blue)
![Stack](https://img.shields.io/badge/stack-nhost%20%2B%20Hasura%20%2B%20Next.js-purple)

## Features

- **6 Step Types**: LLM Call (NVIDIA API), HTTP Request, DB Write, Notify, Conditional Branch, Approval Gate
- **4 Trigger Types**: Manual, Webhook, Scheduled (cron), Database Event
- **Two-Layer Permissions**: Org+role scoping via Hasura row-level permissions + step-level gating in Action handlers
- **Real-Time Progress**: GraphQL subscriptions for live step-by-step workflow execution
- **Multi-Org Isolation**: Airtight cross-organization data isolation, even against direct ID guessing
- **Approval Workflow**: Pause/resume runs at approval gates with role-based authorization
- **Usage Quotas**: Per-org quota tracking with enforcement

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Database | PostgreSQL (via nhost) |
| API | Hasura GraphQL Engine |
| Auth | nhost Auth (JWT) |
| Backend | nhost Serverless Functions (TypeScript) |
| Frontend | Next.js 14 (App Router) |
| LLM | NVIDIA NIM API (Llama 3.1) |
| Real-time | Hasura GraphQL Subscriptions (WebSocket) |

## Architecture

```
┌─────────────────────────────────────────────┐
│                Next.js Frontend             │
│  (Auth, Workflow Builder, Live Run Viewer)  │
└──────────────────┬──────────────────────────┘
                   │ GraphQL + WebSocket
┌──────────────────▼──────────────────────────┐
│           Hasura GraphQL Engine              │
│  (Permissions, Subscriptions, Actions)      │
├──────────────┬───────────────┬──────────────┤
│  PostgreSQL  │   Actions →   │ Event/Cron   │
│  (Schema +   │   Serverless  │  Triggers →  │
│   Permissions│   Functions   │  Functions   │
└──────────────┴───────┬───────┴──────────────┘
                       │
              ┌────────▼────────┐
              │  NVIDIA NIM API │
              │  External APIs  │
              └─────────────────┘
```

## Prerequisites

- **Docker Desktop** — required for nhost local development
- **Node.js 18+** — for the frontend and functions
- **nhost CLI** — install with `npm install -g nhost`

## Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/ai-workflow-builder.git
cd ai-workflow-builder
```

### 2. Configure Environment

```bash
# Copy environment template
cp .env.example .env

# Edit .env and set your API keys
# NVIDIA_API_KEY is required for LLM steps (or they'll use a stub)
```

### 3. Start nhost Backend

```bash
# Start all backend services (Postgres, Hasura, Auth, Functions)
nhost up

# This runs migrations automatically and applies Hasura metadata
# Hasura Console: http://localhost:1337
# GraphQL Endpoint: http://localhost:1337/v1/graphql
# Auth: http://localhost:1337/v1/auth
# Functions: http://localhost:1337/v1/functions
```

### 4. Install Function Dependencies

```bash
cd functions
npm install
cd ..
```

### 5. Start the Frontend

```bash
cd frontend
npm install
npm run dev

# Frontend: http://localhost:3000
```

### 6. Create Test Users & Organizations

Open the Hasura Console at `http://localhost:1337` and:

1. Sign up two users via the Auth API or frontend
2. Create two organizations
3. Add users to organizations with different roles

Or use the seed script:
```bash
node scripts/seed.js
```

## API Keys

| Key | Required | Free Tier |
|-----|----------|-----------|
| NVIDIA NIM API | Optional (stubbed if missing) | Yes — [build.nvidia.com](https://build.nvidia.com) |

If no NVIDIA API key is provided, LLM calls will return a stubbed response with a 2-second artificial delay.

## Project Structure

```
ai-workflow-builder/
├── nhost/
│   ├── nhost.toml              # nhost infrastructure config
│   ├── metadata/               # Hasura metadata (tables, permissions, actions)
│   │   ├── actions.yaml        # Hasura Action definitions
│   │   ├── actions.graphql     # Action GraphQL types
│   │   ├── cron_triggers.yaml  # Scheduled triggers
│   │   └── databases/default/tables/  # Per-table metadata
│   └── migrations/default/     # PostgreSQL schema migrations
├── functions/                  # nhost serverless functions
│   ├── trigger-workflow-run.ts # Core workflow executor (Action handler)
│   ├── approve-step.ts         # Approval gate handler (Action handler)
│   ├── webhook-trigger.ts      # Webhook trigger endpoint
│   ├── _utils/                 # Shared utilities
│   │   ├── graphql.ts          # Admin GraphQL client
│   │   ├── permissions.ts      # Role checking helpers
│   │   └── steps/              # Step type executors
│   ├── events/                 # Event trigger handlers
│   └── cron/                   # Cron trigger handlers
├── frontend/                   # Next.js application
│   ├── app/                    # App Router pages
│   ├── components/             # Reusable UI components
│   └── lib/                    # GraphQL operations, nhost client
├── .env.example                # Environment variable template
└── README.md                   # This file
```

## Database Schema

```
organizations ──┬── org_members ──── auth.users
                ├── workflows ──┬── workflow_steps
                │               ├── workflow_triggers
                │               └── workflow_runs ──── step_runs
                └── org_usage_stats (view)
```

## Permission Model

### Layer 1 — Hasura Row-Level Permissions (Org + Role Scoping)

Every database query is filtered through `org_members` to verify:
1. The user is a member of the organization
2. The user's role grants the required access level

| Role | Workflows | Steps/Triggers | Runs | Members |
|------|-----------|---------------|------|---------|
| Owner | Full CRUD | Full CRUD | Create/View | Manage |
| Editor | Create/Edit/View | Create/Edit/View | Create/View | View |
| Viewer | View only | View only | View only | View |

An editor in Org A **cannot** see or touch Org B's data even with the same role.

### Layer 2 — Action Handler Code (Step-Level Gating)

Enforced imperatively in serverless functions, not database permissions:
- **db_write, webhook trigger, notify steps**: Only an `owner` can add these step types
- **approval_gate clearance**: The `approveStep` Action checks the approver's role before resuming the run

## Deployment

### Frontend (Vercel)

```bash
cd frontend
vercel
```

Set environment variables in Vercel:
- `NEXT_PUBLIC_NHOST_SUBDOMAIN` — your nhost subdomain
- `NEXT_PUBLIC_NHOST_REGION` — your nhost region

### Backend (nhost Cloud)

1. Create a project at [app.nhost.io](https://app.nhost.io)
2. Connect your GitHub repo
3. Set environment variables:
   - `NVIDIA_API_KEY` — your NVIDIA NIM API key
4. Push to deploy — nhost auto-applies migrations and metadata

## License

MIT
