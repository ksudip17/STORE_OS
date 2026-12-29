# StoreOS

Multi-tenant customer credit (udharo) tracking for small shops, built with Next.js and Supabase.

StoreOS replaces the paper **khata** used by shop owners in Nepal. An owner manages one or more stores, records each customer's sales and payments, and always knows who owes money and who has paid ahead. Balances are updated by the database, wrong entries are corrected without erasing history, and an AI assistant answers questions about the business in plain language.

[Live demo](https://storeosnp.vercel.app)

## Screenshots

| Landing page | Dashboard | Store detail |
|---|---|---|
| ![Landing page](./public/screenshots/landing.png) | ![Dashboard](./public/screenshots/dashboard.png) | ![Store detail](./public/screenshots/store.png) |

| Customer panel | AI assistant | Analytics |
|---|---|---|
| ![Customer panel](./public/screenshots/customer.png) | ![AI assistant](./public/screenshots/ai.png) | ![Analytics](./public/screenshots/analytics.png) |

## Features

- Google sign-in, with each owner's data isolated by Row Level Security
- Multiple stores per account
- Customers with a running balance: Due, Advance or Clear
- Sales and payments, with quantity × rate calculation and one-click Full Pay
- Opening balance recorded as its own entry, so history adds up to the balance
- Reversal of a wrong entry, without editing or deleting history
- Customer deletion with a typed confirmation
- Analytics: six months of sales and payments (Nepal time), top dues and balance distribution
- PDF account statement per customer
- Live updates through Supabase Realtime
- AI assistant for questions about your own business data
- Unit tests for the totals, date and currency rules

## Architecture

```mermaid
flowchart LR
    Browser["Browser<br/>(React 19)"]

    subgraph Next["Next.js 16"]
        MW["Middleware<br/>session refresh + route guard"]
        Pages["Server Components<br/>reads"]
        Actions["Server Actions<br/>validate + ownership check"]
        AI["/api/ai<br/>auth + rate limit"]
    end

    subgraph Supabase["Supabase"]
        Auth["Auth<br/>(Google OAuth)"]
        DB[("PostgreSQL<br/>Row Level Security<br/>balance trigger")]
        RT["Realtime"]
    end

    Groq["Groq<br/>Llama 3.3 70B"]

    Browser --> MW
    MW --> Pages
    MW --> Actions
    Browser --> AI
    Browser --> Auth
    Pages --> DB
    Actions --> DB
    AI --> DB
    AI --> Groq
    DB --> RT
    RT -->|"changes"| Browser
```

### Data model

```mermaid
erDiagram
    AUTH_USER ||--|| PROFILE : "has"
    AUTH_USER ||--o{ STORE : "owns"
    STORE ||--o{ CUSTOMER : "has"
    CUSTOMER ||--o{ TRANSACTION : "has"
    TRANSACTION |o--o| TRANSACTION : "reverses"

    PROFILE {
        uuid id
        string full_name
        string avatar_url
    }
    STORE {
        uuid id
        uuid user_id
        string name
        string type
        string description
    }
    CUSTOMER {
        uuid id
        uuid store_id
        string name
        string phone
        string address
        decimal balance
    }
    TRANSACTION {
        uuid id
        uuid customer_id
        string type
        decimal amount
        string product
        decimal quantity
        decimal rate
        string description
        timestamptz date
        boolean is_opening
        uuid reversal_of
    }
```

| Table | Purpose |
|---|---|
| `profiles` | Name and avatar, created automatically at sign-up |
| `stores` | A shop owned by one user |
| `customers` | A customer of one store. A negative balance is due, a positive one is advance |
| `transactions` | A sale or payment. Added, never edited |

### Recording a sale or payment

```mermaid
sequenceDiagram
    participant C as Browser
    participant A as addTransaction (Server Action)
    participant D as PostgreSQL

    C->>A: customer, type, amount
    A->>A: validate input with Zod
    A->>D: does this customer belong to the user's store?
    alt allowed
        A->>D: insert transaction (checked by RLS)
        D->>D: trigger updates the customer balance
        A-->>C: success
        D-->>C: Realtime event, page refreshes
    else invalid or not allowed
        A-->>C: error message
    end
```

### How balances stay correct

1. The app never calculates a new balance. A database trigger applies each transaction: a sale subtracts, a payment adds.
2. Transactions have no update or delete permission, and users have no permission to write the `balance` column.
3. A mistake is corrected by a reversal, an opposite entry that points to the original. The database allows one reversal per entry.
4. Opening balances and reversed pairs stay in the history but are left out of sales and payment totals.

## Security

| Layer | What it does |
|---|---|
| Middleware | Refreshes the session and keeps signed-out visitors out of dashboard pages |
| Server Actions | Validate input and check ownership before writing |
| Row Level Security | Limits every user to their own stores, customers and transactions |
| Database grants | Signed-out visitors have no table access |
| HTTP headers | Content Security Policy, HSTS and related headers |

## AI assistant

`POST /api/ai` needs a signed-in user. It builds a summary from that user's data and sends it to Groq.

- **What is sent to Groq:** store names and types, customer names, balances, totals and recent transactions. Phone numbers, addresses and the owner's email are not sent.
- Limits: 10 requests per user per minute, and 2,000 characters per message.
- The rate limit is kept in memory, so it applies per server instance.

## Local setup

Requires Node.js 22.18 or newer, a [Supabase](https://supabase.com) project, a [Groq](https://console.groq.com) API key and a Google Cloud OAuth client.

```bash
git clone https://github.com/ksudip17/STORE_OS.git
cd STORE_OS
npm install
```

### 1. Database

**New project:** run all of `supabase/schema.sql` once in the Supabase SQL Editor. Do not run the migrations.

**Existing database:** run only the files in `supabase/migrations` that it does not have yet, in name order. Run them before deploying the code that needs them.

| Migration | Adds |
|---|---|
| `20261229000000_opening_balance.sql` | Opening balance entries |
| `20261230000000_transaction_reversal.sql` | Reversals (run once) |
| `20261231000000_protect_balance.sql` | Balances writable only through transactions |

Do not re-run an older migration after a newer one.

### 2. Google sign-in

1. In Supabase, open **Authentication → Sign In / Providers → Google** and copy the callback URL.
2. In Google Cloud, create a **Web application** OAuth client and add that URL as an authorized redirect URI.
3. Paste the client ID and secret into Supabase and enable the provider.
4. Under **Authentication → URL Configuration**, set the Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` as a redirect URL.

### 3. Environment variables

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
GROQ_API_KEY=gsk_...
```

Use the **publishable** key. The app does not need the secret or service role key.

### 4. Run

```bash
npm run dev
```

Open http://localhost:3000.

## Deployment

The app runs on Vercel.

1. Import the repository and add the three environment variables.
2. In Supabase, set the Site URL to your live address and add `https://<your-domain>/auth/callback` as a redirect URL.
3. In Google Cloud, add your live address as an authorized JavaScript origin.

## Tests

```bash
npm test
```

| File | Covers |
|---|---|
| `tests/ledger.test.mjs` | Which entries count towards totals |
| `tests/nepal-time.test.mjs` | Month boundaries in Nepal time |
| `tests/utils.test.mjs` | Currency formatting and balance status |

These do not cover the database rules or the screens.

## Project structure

```
src/
├── app/
│   ├── (dashboard)/     # dashboard, store, customers, transactions, profile
│   ├── api/ai/          # AI assistant endpoint
│   ├── auth/callback/   # OAuth callback
│   └── page.tsx         # landing page and sign-in
├── components/          # customer, store, shared and UI components
├── hooks/               # AI chat and Realtime
├── lib/
│   ├── actions/         # server actions
│   └── supabase/        # clients and data helpers
└── middleware.ts
supabase/
├── schema.sql           # full schema for a new database
└── migrations/          # changes for existing databases
tests/
```

## Tech stack

Next.js 16, React 19, TypeScript, Tailwind CSS, shadcn/ui, Supabase (PostgreSQL, Auth, Realtime), Groq, Zod, Recharts, react-pdf.

## Author

Sudip Khatiwada · [khatiwadasudip.com.np](https://khatiwadasudip.com.np) · [github.com/ksudip17](https://github.com/ksudip17) · [LinkedIn](https://linkedin.com/in/sudipkhatiwada)
