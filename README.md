# LB — Business Workspace (React + Node.js + SQL Server)

A professional multi-company web app with a Node.js (Express) backend and a React (Vite)
frontend, backed by a hosted SQL Server database (`db91726` on `db91726.public.databaseasp.net`,
SQL authentication via ODBC Driver 18; the data was migrated from the original local
`lb` database on `SQLEXPRESS01`). New users create an account, sign in,
set up their first company, and land on the LB dashboard. From there they can switch between
companies, create new ones, manage their financial year, and use a built-in calculator popup.

The UI ships with dark (default) and light themes plus a **System** option that follows the OS
`prefers-color-scheme` live — picked from the **Light / Dark / System** dropdown in the dashboard
top bar. Cyan/blue accents (logo, buttons, focus rings, active states and gradients) follow the
same ocean-cyan → blue palette in both themes.

## Folder structure

```
lb/
├── frontend/                        # React frontend (Vite)
│   ├── public/                      # static assets (LB favicon.svg)
│   ├── src/
│   │   ├── api/auth.js              # fetch wrapper, token + active-company storage, auth/company API
│   │   ├── components/
│   │   │   ├── AuthPage.jsx         # split layout with Sign in / Create account tabs
│   │   │   ├── LoginForm.jsx
│   │   │   ├── RegisterForm.jsx     # full name, email, password + strength meter
│   │   │   ├── Onboarding.jsx       # company setup ("What's your business called?") + add mode
│   │   │   ├── Dashboard.jsx        # top bar, theme dropdown, company pill/menu, sidebar, views
│   │   │   ├── DashboardOverview.jsx# business overview dashboard (KPIs, charts, empty states)
│   │   │   ├── CompanySwitcher.jsx  # "Select Company" full-screen switcher
│   │   │   ├── Calculator.jsx       # working calculator popup
│   │   │   ├── Logo.jsx             # cyan → blue LB brand mark
│   │   │   ├── Flag.jsx             # country flags for the phone code picker
│   │   │   ├── InputField.jsx
│   │   │   ├── PasswordStrength.jsx
│   │   │   └── icons.jsx            # inline SVG icon set
│   │   ├── App.jsx                  # session check → AuthPage / Onboarding / Dashboard
│   │   ├── App.css                  # theme + all component styles + light overrides + responsive rules
│   │   ├── index.css                # design tokens (dark + :root[data-theme='light'] palette, radii, shadows)
│   │   ├── theme.js                 # Light / Dark / System helpers (storage, resolve, apply, OS watch)
│   │   └── main.jsx
│   ├── index.html                   # inline early-theme script (no first-paint flash)
│   ├── package.json
│   ├── vite.config.js               # dev proxy /api → http://localhost:5000
│   └── .oxlintrc.json
├── backend/                         # Node.js + Express API (port 5000)
│   ├── src/
│   │   ├── index.js                 # app entry, health check, error handler
│   │   ├── config.js                # env loading
│   │   ├── db.js                    # SQL Server pool (Windows auth) + tables, migration, slug index
│   │   ├── slug.js                  # company name → URL-friendly slug
│   │   ├── middleware/auth.js       # JWT verification
│   │   └── routes/
│   │       ├── auth.js              # register / login / me
│   │       └── company.js           # GET + POST /api/company
│   ├── .env                         # local settings (not committed)
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

## Features

### Accounts

- **Create account** with full name, email and password (no confirm-password field);
  **Sign in** with email and password on one split-screen page.
- Client-side + server-side validation, inline field errors, loading states, show/hide password.
- Password strength meter on registration.
- Passwords hashed with **bcrypt**, sessions secured with **JWT** (7 days).
- Session survives a page refresh (`GET /api/auth/me`).

### Guided company onboarding

- Shown right after login for accounts that have no company yet:
  company name, mobile number with country-code picker, "Do you have a GSTIN?" (Yes / No) and
  an optional GSTIN with format validation.
- The same screen is reused in **add mode** from the Select Company page ("Add a new company",
  Cancel button, submit labelled "Create Company"). After creating, the new company becomes the
  active one and the dashboard opens.

### Dashboard top bar

Single 74px row on desktop, wrapping to two rows on small screens:

- **Left:** LB logo (home), sidebar toggle / hamburger, breadcrumb (`Home › Dashboard`).
- **Right:** **theme dropdown** (Sun / Moon / Monitor icon reflecting the current preference),
  **company pill** (building icon, company name, `FY 2026-2027`) next to the **calculator** icon,
  then optional quick-edit / search / fullscreen icons (hidden ≤1180px), wallet balance,
  notifications bell and log-out power button.

**Theme dropdown** (opens under the icon button; Escape, outside click or opening another popup
closes it):

- `Light` — "Bright, clean workspace"
- `Dark` — "Slate navy, easy on the eyes"
- `System` — "Match your device setting"
- The active option shows a highlight and check mark. The choice is saved in `localStorage`
  (`lb_theme`: `light` | `dark` | `system`, default `dark`), applied as
  `<html data-theme="light|dark">` + `color-scheme`, and re-applied before first paint by an
  inline script in `index.html` so reloads never flash. With `System` selected, the app listens
  to `prefers-color-scheme` changes and switches live. Every screen (auth, onboarding, Select
  Company, dashboard) follows the active theme.

**Company dropdown** (opens under the pill; Escape or outside click closes it):

- `FINANCIAL YEAR` header
- Financial-year card: `2026-2027`, `01 Apr 2026 – 31 Mar 2027`, `Default` badge and a check
  circle (computed from the current date; Indian financial year Apr–Mar)
- `Switch Company` — "Change to another company" → opens the Select Company screen
- `Manage Financial Years` — "Settings & configuration" → opens Settings with a toast

**Calculator popup** (opens under the calculator icon; opening one popup closes the other):

- Real arithmetic with × ÷ precedence over + − (`12 + 5 × 4 = 32`), chaining from the result,
  `±` sign toggle, `%` percent, `AC`, `DEL` (backspace), decimal point, `=`, `Error` on division
  by zero, operator replacement when two operators are pressed in a row.
- Live expression line above the value and an active highlight on the pending operator.
- Full keyboard support (ignored while typing in an input): digits `0–9`, `.` or `,`, `+ - * /`,
  `x`/`X` as multiply, `Enter`/`=` to evaluate, `Backspace` to delete, `Delete`/`C` to clear,
  `Escape` to close. Outside click also closes it, and reopening starts fresh at `0`.

### Select Company screen

Full-screen page opened from **Switch Company**:

- Logo, **Select Company** title, subtitle "Choose which company you'd like to access or create a
  new one", and an X button (top right) to go back to the dashboard.
- Filter panel: search by company name or slug, sort dropdown (`Sort by Name`, `Name (Z to A)`,
  `Newest first`, `Oldest first`), grid/list view toggle, divider, stats
  (`N company/companies` · `Showing X of Y`) and filter chips `All N`, `My companies N`,
  `Customer 0`.
- **Invited by your mobile number?** link that toggles a short hint.
- `MY COMPANIES` section with a responsive 2-column grid of company cards: building icon, name,
  `@slug`, `OWNER` badge and a full-width `Access →` button. The currently active card gets a
  cyan border and check mark.
- **Create New Company** is a card in the same grid (same size, radius, border, gradient and
  shadow as the company cards; blue plus icon, "Set up a new business entity", `Create Company →`
  CTA in the Access slot). It sits beside the company cards in grid view, becomes a compact row
  in list view and stacks full-width on small screens → add-mode onboarding.
- `Customer` filter shows an empty state with a "Show my companies" button; a search with no
  matches shows a "Clear search" button.
- Company cards show only real data (name, slug, role) — there are no trial, expiry or other
  dummy labels.
- **Sign out** button and footer `© 2026 LB. All rights reserved.` with Privacy / Terms / Support
  links (toast placeholders).
- List view collapses back to stacked cards on small screens.

### Dashboard workspace

- Icon rail: Favourites, Dashboard, **Sales** (invoices), Purchases, Customers, Expenses,
  Calculator, Products, Settings, plus Profile and Help at the bottom (becomes a slide-in drawer
  with backdrop ≤900px; collapsible on desktop).
- **Fly-out menu panel** — clicking any rail icon opens a second sidebar panel next to the rail
  (Laabam-style): header with section icon, title and close (X), `Search menu...` box, grouped
  menu items with icons and an active-item highlight, and `Quick actions` with `+` items.
  Clicking the same icon again, X, Escape or the mobile backdrop closes it; on phones it slides
  over the drawer and closes after you pick an item. Every icon has its own menu:
  - **Sales** — Dashboard, Documents (Quotations, Estimates, Sales Orders, From Customers,
    Delivery Orders, Proforma Invoice, Sales Invoices) and Quick actions (New Quotation,
    Create Invoice); items marked with a star can be pinned.
  - **Dashboard** — Overview, Reports (Sales Report, Purchase Report, Profit & Loss, Cash Flow)
    and quick actions.
  - **Purchases, Customers, Expenses, Products** — Dashboard item, section documents/parties/
    catalogue and quick actions.
  - **Calculator** — Basic Calculator (opens the calculator popup), GST Calculator, TDS
    Calculator.
  - **Settings** — Workspace (Business Settings, Company Profile, Financial Year, Team & Access)
    and Books (Bank Accounts, Opening Balances, Journal Entries, Payments).
  - **Profile** — My Profile, Switch Company, Log out. **Help** — Help & Support, Contact Support.
  - **Favourites** — lists every pinned item (stars are saved in `lb_fav_menu`; Sales
    Quotations, Sales Orders, Delivery Orders and Sales Invoices are pinned by default).
- In light theme the rail icons use a strong slate colour (white on the active gradient button)
  so they stay clearly visible, and the fly-out panel switches to a soft light surface.
- **Dashboard** is a full business overview (all values are real zero / empty states until data
  exists — no fake numbers):
  - Header **Dashboard** + "Welcome! Here's your business overview." and the toolbar: **Period**
    dropdown (current + previous two financial years — switches the Invoice Overview range,
    Income vs Expenses labels and the Revenue vs Expenses title), **Refresh** (spins and shows a
    `Dashboard is up to date` toast), **Business overview** / **Customise dashboard** tabs, and
    the **New Invoice** button (opens Invoices).
  - **Customise dashboard** lists 12 sections with on/off switches and **Reset to default**;
    hidden sections are stored in `lb_dash_hidden_sections`.
  - **Getting started** checklist (9 items, `X of 9 completed`; GSTIN item completes when the
    company has a GSTIN; pending items open their section; `Hide this` closes the card).
  - KPI cards: Total Revenue, Outstanding Invoices, Total Bank Balance, Net Profit; then
    Overdue Amount, Outstanding Salary, Net Cash Flow, Total Assets.
  - **Invoice Overview** (Overdue / Not paid / Partially paid / Fully paid / Draft + Total
    invoiced inc. tax), **Income vs Expenses** donuts for this year, last year and the last two
    financial years, **Revenue vs Expenses** and **Cash Flow Trend** charts.
  - **Bank Accounts**, **Recent Journal Entries**, **Recent Invoices**, **Recent Payments** and
    **Top Customers by Revenue** cards with clean empty states and `View all` links.
  - No tutorial, trial or expiry elements — the workspace stays clean.
- **Profile** view shows the user, the active company (name, mobile, GSTIN, financial year) and a
  log-out button. Other sections (Invoices, Purchases, Customers, Expenses, Products, Bank
  Accounts, Journal Entries, Payments, Opening Balances, Team, Settings, etc.) are styled
  placeholder pages for now.
- The active company and session survive refresh: the last selected company id is stored in
  `localStorage` and falls back to the user's first company if it no longer exists.

### Responsive design

- Breakpoints tuned for 1440 / 1280 / 1024 / 768 (single-row topbar) and 760 / 720 / 640 / 600 /
  560 / 480 / 370 (two-row topbar, drawer sidebar, single-column company cards, full-screen
  popups that stay inside the viewport, no horizontal overflow down to 320px).

## Prerequisites

- Node.js 22+
- A reachable SQL Server database. The app is currently configured for the hosted database
  `db91726` on `db91726.public.databaseasp.net` (SQL Server 2025, **SQL authentication**).
  The original local `SQLEXPRESS01` / `lb` database is no longer used by the backend.
- ODBC Driver 18 for SQL Server (Windows)

## Setup

```bash
# Frontend dependencies
cd frontend
npm install

# Backend dependencies
cd ../backend
npm install
```

Check `backend/.env` (copy from `backend/.env.example` if missing):

```env
PORT=5000
CLIENT_ORIGIN=http://localhost:5173

# Hosted SQL Server — SQL authentication
DB_SERVER=db91726.public.databaseasp.net
DB_DATABASE=db91726
DB_USER=db91726_solai
DB_PASSWORD=<database password>
DB_ODBC_DRIVER=ODBC Driver 18 for SQL Server

JWT_SECRET=<long random string>
JWT_EXPIRES_IN=7d
```

How `backend/src/db.js` builds the ODBC connection string (ODBC Driver 18, `Encrypt=Yes;
TrustServerCertificate=Yes`):

- `DB_USER` + `DB_PASSWORD` set → SQL authentication (`Uid=…;Pwd={…};` + `MultipleActiveResultSets=True`)
- neither set → Windows Authentication (`Trusted_Connection=Yes`, e.g. local SQL Express:
  `DB_SERVER=localhost\SQLEXPRESS01`, `DB_DATABASE=lb`)
- `DB_CONNECTION_STRING` set → used verbatim and overrides everything above. When writing a raw
  ODBC string yourself, use `Uid=` / `Pwd=` (not `User Id=` / `Password=`), e.g.
  `Driver={ODBC Driver 18 for SQL Server};Server=db91726.public.databaseasp.net;Database=db91726;Uid=db91726_solai;Pwd={…};Encrypt=Yes;TrustServerCertificate=Yes;MultipleActiveResultSets=True;`
  Braces around the password are unwrapped by ODBC; special characters such as `@ + ?` are fine.

## Run

Open two terminals:

```bash
# Terminal 1 — backend API  → http://localhost:5000
cd backend
npm run dev

# Terminal 2 — frontend     → http://localhost:5173
cd frontend
npm run dev
```

Then open **http://localhost:5173**.

**Flow:** Create account → Sign in → Company setup → Dashboard. Accounts that already have at
least one company go straight to the Dashboard after signing in.

Useful checks:

```bash
cd frontend && npm run lint     # oxlint
cd frontend && npm run build    # production bundle in frontend/dist
```

## API

| Method | Endpoint             | Body                                                               | Auth   | Result                                                         |
| ------ | -------------------- | ------------------------------------------------------------------ | ------ | -------------------------------------------------------------- |
| GET    | `/api/health`        | –                                                                  | –      | Database connection status                                     |
| POST   | `/api/auth/register` | `{ fullName, email, password }`                                    | –      | 201 created / 409 email exists                                 |
| POST   | `/api/auth/login`    | `{ email, password }`                                              | –      | `{ token, user, companies }` (`companies` may be `[]`)         |
| GET    | `/api/auth/me`       | –                                                                  | Bearer | `{ user, companies }` for the current token                    |
| GET    | `/api/company`       | –                                                                  | Bearer | `{ companies }` owned by the user, ordered by id ascending     |
| POST   | `/api/company`       | `{ companyName, mobileCountryCode, mobileNumber, hasGstin, gstin }` | Bearer | 201 `{ message, company }` — a user can own many companies     |

Company object: `{ id, name, slug, mobileCountryCode, mobileNumber, hasGstin, gstin, createdAt }`.

Validation rules:

- `fullName`: 2–80 characters, letters/spaces/apostrophes/periods/hyphens
- `email`: valid email address, stored lower-case, unique
- `password`: 8–72 characters, at least one letter and one number
- `companyName`: 2–150 characters (trimmed, repeated spaces collapsed)
- `mobileCountryCode`: one of `+91, +1, +44, +971, +65, +61, +94, +60`; `+91` numbers must be
  10 digits starting with 6–9, other countries 6–15 digits
- `gstin`: optional when `hasGstin` is true; if given must be a valid 15-character GSTIN
  (`22AAAAA0000A1Z5`)

### Slug generation

- `backend/src/slug.js` turns the company name into a URL-friendly slug: NFKD-normalised,
  lower-case, non-alphanumerics collapsed to `-`, max 60 characters, fallback `company` when the
  name has no Latin letters/digits (e.g. `Acme Traders` → `acme-traders`, `வணிகம்` → `company`).
- Slugs are globally unique: collisions get a numeric suffix (`acme-traders-2`, `company-2`,
  `vision-info-tech-2`, …). The insert retries a few times if two requests race for the same
  slug against the unique index `UX_Companies_Slug`.

## Database

`dbo.Users` and `dbo.Companies` in the configured database (`db91726`) are created on server
start if missing, and older installs are migrated automatically:

- `UQ_Companies_User` (the old one-company-per-user unique constraint) is dropped.
- `slug NVARCHAR(80) NULL` is added to `dbo.Companies` if missing.
- `UX_Companies_Slug` — a unique filtered index on `slug WHERE slug IS NOT NULL` — is created in
  a separate batch (so SQL Server can resolve the newly added column).
- Existing companies without a slug are backfilled with unique slugs on startup.

**Migrated data (from local `SQLEXPRESS01` / `lb` → hosted `db91726`):** both tables, all
constraints (`PK_Users`, `UQ_Users_Email`, `PK_Companies`, `FK_Companies_Users`,
`UX_Companies_Slug`) and all rows were copied with IDs, hashes, slugs and timestamps preserved,
and the identity seeds were reseeded to the highest copied IDs:

| Table | Rows copied |
| ----- | ----------- |
| `dbo.Users` | `id 1` — `visioninfotech@gmail.com` |
| `dbo.Companies` | `id 3` — `vision info tech` (`vision-info-tech`, user 1) |

**dbo.Users**

| Column          | Type          | Notes                                  |
| --------------- | ------------- | -------------------------------------- |
| `id`            | INT IDENTITY  | Primary key                            |
| `full_name`     | NVARCHAR(100) | Display name                           |
| `email`         | NVARCHAR(255) | Unique, stored lower-case              |
| `password_hash` | NVARCHAR(255) | bcrypt hash (never plain text)         |
| `created_at`    | DATETIME2(0)  | UTC timestamp                          |

**dbo.Companies**

| Column                | Type          | Notes                                             |
| --------------------- | ------------- | ------------------------------------------------- |
| `id`                  | INT IDENTITY  | Primary key                                       |
| `user_id`             | INT           | FK → `dbo.Users(id)` ON DELETE CASCADE (not unique) |
| `company_name`        | NVARCHAR(150) | Company / business name                           |
| `slug`                | NVARCHAR(80)  | URL-friendly handle, unique when not NULL         |
| `mobile_country_code` | NVARCHAR(8)   | e.g. `+91`                                        |
| `mobile_number`       | NVARCHAR(20)  | Digits only                                       |
| `has_gstin`           | BIT           | Whether the business has a GSTIN                  |
| `gstin`               | NVARCHAR(15)  | NULL when not provided                            |
| `created_at`          | DATETIME2(0)  | UTC timestamp                                     |

> **Note for `sqlcmd`:** because of the filtered index `UX_Companies_Slug`, ad-hoc
> `DELETE`/`UPDATE` statements on `dbo.Companies` need `SET QUOTED_IDENTIFIER ON;` in the same
> batch (sqlcmd defaults to OFF). The Node.js driver already sets it.

## Client-side storage

| Key                        | Contents                                                              |
| -------------------------- | --------------------------------------------------------------------- |
| `lb_token`                 | JWT returned by login                                                 |
| `lb_company_id`            | Id of the active company (fallback: first company returned)           |
| `lb_theme`                 | Theme preference: `light`, `dark` or `system` (default `dark`)        |
| `lb_dash_hidden_sections`  | JSON array of dashboard section ids hidden from the overview          |
| `lb_fav_menu`              | JSON array of pinned fly-out menu item ids shown in Favourites         |

`lb_token` and `lb_company_id` are cleared on sign out; the theme preference, hidden dashboard
sections and pinned menu items are kept per browser.

## Notes

- In production, build the frontend with `npm run build` (inside `frontend/`) and serve `dist/`
  behind your web server, keeping `/api` pointed at the Node server.
- The JWT is stored in `localStorage`. For higher-security production setups, switch to an
  `httpOnly` cookie.
- The financial year (`2026-2027`, `01 Apr 2026 – 31 Mar 2027`) is computed from the current
  date.
- Do not add fake, trial/expiry or tutorial/placeholder filler UI — only real data and working
  actions belong in the app.
- Dashboard sections other than Dashboard and Profile are attractive placeholder pages for now
  and are ready to be wired to real data.
