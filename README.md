# 🌿 Rayeva AI Modules

> **AI-powered modules for sustainable commerce** — Auto-categorization, B2B proposal generation, and a foundation for impact reporting and WhatsApp support.

Built for the Rayeva Full Stack / AI Internship Assignment.

---

## Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Setup & Running](#setup--running)
3. [Module 1: AI Auto-Category & Tag Generator](#module-1-ai-auto-category--tag-generator)
4. [Module 2: AI B2B Proposal Generator](#module-2-ai-b2b-proposal-generator)
5. [AI Prompt Design](#ai-prompt-design)
6. [API Reference](#api-reference)
7. [Module 3 Architecture Outline (Impact Reporting)](#module-3-architecture-outline)
8. [Module 4 Architecture Outline (WhatsApp Bot)](#module-4-architecture-outline)

---

## Architecture Overview

The project follows a clean, layered architecture with strict separation between AI logic and business logic:

```
┌─────────────────────────────────────────────┐
│              HTTP Layer (Express)            │
│    Routes → Controllers → Business Logic     │
├──────────────┬──────────────────────────────┤
│  AI Layer    │       Data Layer              │
│  OpenAI API  │  SQLite (better-sqlite3)      │
│  Zod Schemas │  Repositories / DB Queries    │
│  AI Logger   │  ai_logs / products / proposals│
└──────────────┴──────────────────────────────┘
```

### Key Architectural Principles

| Principle | Implementation |
|-----------|----------------|
| **Clean Separation** | `OpenAIService.ts` only calls the API. Controllers own all business logic + validation. |
| **Structured AI Outputs** | All AI responses are enforced as JSON via `response_format: json_object` and then validated with Zod schemas. |
| **Prompt + Response Logging** | Every AI call (success or failure) is persisted to `ai_logs` table via `AILoggerService.ts`. |
| **Env-based API Key Management** | API key lives only in `.env`, validated at startup. Never committed to git. |
| **Error Handling** | Centralized `errorHandler` middleware catches errors from all routes. Validation errors return 400, AI failures return 502. |

### Tech Stack
- **Runtime**: Node.js 18+ with TypeScript
- **Framework**: Express.js
- **AI Provider**: OpenAI (`gpt-4o-mini`)
- **Structured Outputs**: Zod validation
- **Database**: SQLite via `better-sqlite3` (zero-config, embed-safe)
- **Configuration**: `dotenv`

---

## Setup & Running

### Prerequisites
- Node.js 18 or higher
- An OpenAI API key ([get one here](https://platform.openai.com/api-keys))

### Installation

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd rayeva-ai-modules

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env and add your OpenAI API key:
#   OPENAI_API_KEY=sk-your-key-here
```

### Running

```bash
# Start the development server (auto-reloads on changes)
npm run dev

# Server will start at http://localhost:3000
# Health check: http://localhost:3000/health
```

### Running Tests

> ⚠️ The server must be running in another terminal before executing tests.

```bash
# Test Module 1 (Auto-Category)
npm run test:module1

# Test Module 2 (B2B Proposal Generator)
npm run test:module2
```

---

## Module 1: AI Auto-Category & Tag Generator

**Endpoint**: `POST /api/products/categorize`

Analyzes a product's name, description, and materials to automatically assign a category, suggest a sub-category, generate 5–10 SEO tags, identify applicable sustainability filters, and return a confidence score.

### Request
```json
{
  "productName": "BambooFresh Toothbrush",
  "description": "Sustainably sourced bamboo handle with biodegradable bristles. Zero plastic design, wrapped in recycled paper.",
  "materials": "Bamboo, plant-based nylon bristles, recycled paper packaging",
  "brand": "BambooFresh"
}
```

### Response
```json
{
  "success": true,
  "message": "Product categorized and stored successfully.",
  "data": {
    "product": {
      "id": 1,
      "name": "BambooFresh Toothbrush",
      "category": "Personal Care & Hygiene",
      "sub_category": "Bamboo Dental Care",
      ...
    },
    "ai_output": {
      "primary_category": "Personal Care & Hygiene",
      "sub_category": "Bamboo Dental Care",
      "seo_tags": ["bamboo toothbrush", "eco-friendly toothbrush", "plastic-free dental", "sustainable oral care", "biodegradable toothbrush", "zero waste hygiene"],
      "sustainability_filters": ["plastic-free", "biodegradable", "compostable"],
      "confidence_score": 0.97,
      "reasoning": "The bamboo handle and plant-based bristles clearly place this in personal care; the dental use case makes Bamboo Dental Care the obvious sub-category."
    },
    "meta": { "tokens_used": 412, "latency_ms": 1240 }
  }
}
```

### What Gets Stored
The result is saved to the `products` table in SQLite. The AI prompt and raw response are stored in the `ai_logs` table.

---

## Module 2: AI B2B Proposal Generator

**Endpoint**: `POST /api/proposals/generate`

Generates a full sustainable procurement proposal for a B2B client. Includes a tailored product mix, budget allocation, cost breakdown, and impact positioning summary. Budget constraints are enforced at both the prompt level and server-side validation.

### Request
```json
{
  "clientName": "GreenPath Wellness Pvt. Ltd.",
  "budgetLimitInr": 50000,
  "requirements": "Switching our office of 30 employees to sustainable alternatives for personal care and office supplies.",
  "sustainabilityFocus": "plastic-free, vegan",
  "deliveryTimeline": "within 3 weeks"
}
```

### Response
```json
{
  "success": true,
  "data": {
    "ai_output": {
      "proposal_title": "Sustainable Office Transition Proposal for GreenPath Wellness",
      "product_mix": [
        {
          "product_name": "Bamboo Ballpoint Pens (Pack of 10)",
          "category": "Office & Stationery",
          "sustainability_highlights": ["plastic-free", "biodegradable"],
          "quantity": 50,
          "unit_price_inr": 120,
          "total_price_inr": 6000,
          "rationale": "Replaces plastic pens for all 30 employees with adequate surplus."
        }
        // ... more items
      ],
      "budget_allocation": {
        "total_budget_inr": 50000,
        "allocated_inr": 44200,
        "remaining_budget_inr": 5800,
        "allocation_percentage": 88.4,
        "allocation_by_category": { "Office & Stationery": 14000, "Personal Care & Hygiene": 30200 }
      },
      "cost_breakdown": {
        "product_cost_inr": 44200,
        "estimated_shipping_inr": 2652,
        "estimated_taxes_inr": 7956,
        "total_estimated_cost_inr": 49808
      },
      "impact_positioning_summary": "By transitioning to Rayeva's curated sustainable products, GreenPath Wellness will eliminate an estimated 18kg of single-use plastic annually...",
      "top_impact_metrics": {
        "estimated_plastic_avoided_kg": 18,
        "estimated_co2_avoided_kg": 45,
        "local_sourcing_percentage": 70
      },
      "recommended_next_steps": ["Schedule a product sample delivery", "Review impact report after 3 months"]
    },
    "meta": { "tokens_used": 1100, "latency_ms": 3800, "budget_utilization_percent": "99.6" }
  }
}
```

---

## AI Prompt Design

### Why Structured Outputs?
All AI prompts use `response_format: { type: 'json_object' }` combined with a Zod schema to enforce structure. This provides a **double safety net**:
1. OpenAI returns valid JSON (`json_object` mode)
2. Zod validates that the JSON has the exact fields and types required

This eliminates the fragility of asking the AI to parse free-text, and ensures the application never passes invalid data to the database.

### Temperature Setting
Both modules use `temperature: 0.3` (low). This prioritizes **consistency and determinism** over creativity — critical for a production catalog tool where the same product should receive the same category each time.

### Constraining the AI to Business Values
Rather than letting the AI invent category names, the system prompt for Module 1 **injects the full exhaustive list of valid categories and sustainability filters** directly into the prompt. This means the AI is forced to pick from the same options as the application's business logic.

```
You MUST choose the primary_category from ONLY these options:
- "Food & Beverage"
- "Personal Care & Hygiene"
- "Home & Cleaning"
... (complete list)
```

### Budget Enforcement (Module 2)
The budget constraint is stated twice:
1. **In the system prompt**: "The total_estimated_cost_inr MUST NOT EXCEED ₹X"
2. **In the server controller**: After parsing the AI response, if `total_estimated_cost_inr > budgetLimitInr`, the request is rejected with a 502 error and the violation is logged.

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Server health check |
| `POST` | `/api/products/categorize` | Module 1: Categorize a product |
| `GET` | `/api/products` | List all categorized products |
| `POST` | `/api/proposals/generate` | Module 2: Generate a B2B proposal |
| `GET` | `/api/proposals` | List all proposals |
| `GET` | `/api/proposals/:id` | Get a specific proposal |
| `GET` | `/api/logs` | View AI interaction logs (supports `?module=` and `?status=` filters) |

---

## Module 3 Architecture Outline

> **AI Impact Reporting Generator** — Automatically generate sustainability impact reports for orders.

### Data Flow
```
Order placed → Impact Module triggered → AI + logic-based estimation → Impact stored with order
```

### Proposed Implementation

**Endpoint**: `POST /api/impact/generate`

**Input**: Order data (products purchased, quantities, suppliers)

**AI Role**: Generate a human-readable impact narrative. Structured metrics (plastic saved, CO₂ avoided) are computed by deterministic business logic, not AI alone, to ensure auditability.

**Business Logic Estimations**:
- **Plastic saved (kg)**: `sum(product.plastic_weight_per_unit * quantity)` — populated from a product attributes table
- **Carbon avoided (kg CO₂)**: `plastic_saved_kg * 2.5` (IPCC-aligned factor for plastic manufacturing emissions)
- **Local sourcing impact**: `(locally_sourced_items / total_items) * 100`%

**AI Prompt Role**: Takes the computed metrics and generates a compelling, human-readable impact statement for the order:
> *"Your order prevented 3.2kg of single-use plastic from entering landfills — equivalent to removing 650 plastic bottles from circulation. By sourcing 70% locally, you supported Indian artisans and reduced transport-related emissions by an estimated 12kg CO₂."*

**Database Schema** (new `impact_reports` table):
```sql
CREATE TABLE impact_reports (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id        TEXT NOT NULL,
  plastic_saved_kg REAL,
  co2_avoided_kg  REAL,
  local_sourcing_pct REAL,
  impact_statement TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);
```

---

## Module 4 Architecture Outline

> **AI WhatsApp Support Bot** — Real-time order support, policy Q&A, and escalation handling via WhatsApp.

### Architecture

```
WhatsApp User → Twilio/WhatsApp Cloud API → Webhook → Bot Controller → AI + DB → Response
```

### Proposed Implementation

**Webhook**: `POST /api/whatsapp/webhook`

**Message Flow**:
1. Incoming message arrives from WhatsApp via Twilio
2. Bot Controller classifies the intent (order status / returns policy / refund) using an AI intent classifier
3. Based on intent:
   - **Order Status**: Query `orders` table with the order ID extracted from message. Return live data.
   - **Return Policy**: AI retrieves answer from a pre-loaded policy document (RAG or injected into prompt context)
   - **Refund/High-priority**: Flag the conversation, escalate to a human agent queue, and notify via email/Slack
4. Send response back via Twilio's WhatsApp API

**Conversation Logging** (`whatsapp_logs` table):
```sql
CREATE TABLE whatsapp_logs (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  phone       TEXT NOT NULL,
  direction   TEXT NOT NULL,  -- 'inbound' | 'outbound'
  message     TEXT NOT NULL,
  intent      TEXT,           -- classified intent
  escalated   INTEGER DEFAULT 0,
  created_at  TEXT DEFAULT (datetime('now'))
);
```

**Libraries**: `twilio` Node.js SDK, `openai` for intent classification + response generation.

**Escalation Logic**: If `intent = 'refund'` OR `sentiment_score < -0.5` → set `escalated = 1`, notify human agent queue via webhook or email.
