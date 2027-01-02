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
│   │   ├── api/products.js          # products & catalogue bootstrap API
│   │   ├── api/purchases.js         # purchase documents bootstrap + CRUD API
│   │   ├── api/payroll.js           # payroll documents bootstrap + CRUD API
│   │   ├── components/
│   │   │   ├── payroll/             # Payroll / HR / Attendance / Recruitment / Compliance module
│   │   │   │   ├── PayrollModule.jsx       # orchestrator, bootstrap, editors/modals, payroll run & payment-slip sync
│   │   │   │   ├── payrollData.js          # options, defaults, salary/CTC calculations, type mappings, CSV helpers
│   │   │   │   ├── payrollUi.jsx           # shared fields, cards, modals, forms, tutorial, tables
│   │   │   │   ├── payroll.css             # `.pay-*` styles (dark + light)
│   │   │   │   ├── payrollLists.jsx        # list views for all payroll entities + employee CSV import
│   │   │   │   ├── payrollFormsCore.jsx    # Employee, Department, Designation, Work Shift, Shift Request, Promotion, Transfer
│   │   │   │   ├── payrollFormsPay.jsx     # Salary Component, Salary Structure, Run Payroll, Salary Payment, Advance, Earnings
│   │   │   │   ├── payrollFormsCompliance.jsx # Principal Employer, Work Order, Workers Comp Policy, Tax Form
│   │   │   │   ├── payrollFormsRecruit.jsx # Job Opening, Applicant, Application, Interview, stage modal
│   │   │   │   ├── payrollLeaveModals.jsx  # Leave Type, Leave Allocation, Apply Leave, Holiday modals
│   │   │   │   ├── payrollPayrollViews.jsx # Salary Payments & Slips, Statutory Payments, PF & ESIC Returns, Attendance, Bulk Mark
│   │   │   │   ├── payrollHrViews.jsx      # Biometric Devices, Kanban Board, Recruitment Stages, Interview Calendar, Notification Preferences
│   │   │   │   └── payrollReports.jsx      # seven payroll reports + CSV/XLSX/PDF/print exports
│   │   │   ├── purchase/            # Purchase module (documents, billing and reports)
│   │   │   │   ├── PurchaseModule.jsx    # orchestrator, bootstrap loading, save/delete handlers
│   │   │   │   ├── purchaseData.js       # options, draft factories, calculations, formatting
│   │   │   │   ├── purchaseUi.jsx        # shared fields, searchable selects, multi-select, header, summary
│   │   │   │   ├── purchase.css          # `.pur-*` styles (dark + light)
│   │   │   │   ├── RequisitionForm.jsx   # Purchase Requisition
│   │   │   │   ├── RfqForm.jsx           # Request for Quotation
│   │   │   │   ├── QuotationForm.jsx     # Vendor Quotation
│   │   │   │   ├── ComparisonView.jsx    # Quotation Comparison
│   │   │   │   ├── PurchaseOrderForm.jsx # Purchase Order
│   │   │   │   ├── GrnForm.jsx           # Goods Received Note
│   │   │   │   ├── ReturnForm.jsx        # Purchase Return
│   │   │   │   ├── BillForm.jsx          # Bills
│   │   │   │   ├── DebitNoteForm.jsx     # Debit Notes
│   │   │   │   ├── RecurringBillsView.jsx # Recurring Bills
│   │   │   │   ├── PaymentForm.jsx       # Purchase Payments
│   │   │   │   ├── ImportDocumentView.jsx # Import a Document
│   │   │   │   ├── ReportsView.jsx       # Purchase Reports (M-T)
│   │   │   │   ├── purchaseList.jsx      # Shared list-first layout + file dropzone
│   │   │   │   ├── purchaseReports.js     # Report aggregation helpers
│   │   │   │   └── reportExport.js        # Client-side CSV / XLSX / landscape PDF / print helpers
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
│   │   │   ├── icons.jsx            # inline SVG icon set
│   │   │   └── settings/            # Company Settings module (33 sections)
│   │   │       ├── nav.js                # shared 33-section navigation (rendered in the sidebar fly-out)
│   │   │       ├── SettingsModule.jsx   # section switch + mobile select + target/focus routing (no inner sidebar)
│   │   │       ├── SettingsProvider.jsx # per-company settings context + audit logging
│   │   │       ├── store.js             # useSetting, storage keys, audit log, formatting helpers
│   │   │       ├── ui.jsx               # shared primitives (SetPage, Card, Modal, Toggle, Accordion…)
│   │   │       ├── CompanyProfile.jsx   # I.A Company Profile (6 tabs, completion meter, danger zone)
│   │   │       ├── companyOps.jsx       # I.B–I.E, I.I–I.L (currency, payroll, terms, troubleshoot…)
│   │   │       ├── access.jsx           # I.F–I.H (users, roles & 245-permission matrix, modules)
│   │   │       ├── reminders.jsx        # II.G–II.I (payment reminders, statements, tracking category)
│   │   │       ├── customTags.jsx       # II.A–II.B (tags, custom fields)
│   │   │       ├── employeeSettings.jsx # II.C Employee Settings
│   │   │       ├── taxModes.jsx         # II.D–II.F (tax slabs, payment modes, charge types)
│   │   │       ├── invoiceSettings.jsx  # II.J Invoice Settings (4 tabs, numbering, signatures, notes)
│   │   │       ├── inventoryProduct.jsx # II.K–II.N (inventory, product, email, workflow rules)
│   │   │       ├── print.jsx            # III.A–III.B (print configurations, templates builder)
│   │   │       └── integrations.jsx     # Integrations A–E (integrations, API keys, agent, devices, gateways)
│   │   ├── App.jsx                  # session check → AuthPage / Onboarding / Dashboard
│   │   ├── App.css                  # theme + all component styles + light overrides + responsive rules
│   │   ├── settings.css             # all `.set-*` styles for the Settings module (imported by App.css)
│   │   ├── index.css                # design tokens (dark + :root[data-theme='light'] palette, radii, shadows)
│   │   ├── theme.js                 # Light / Dark / System helpers (storage, resolve, apply, OS watch)
│   │   └── main.jsx
│   ├── index.html                   # inline early-theme script (no first-paint flash)
│   ├── package.json
│   ├── vite.config.js               # dev proxy /api → http://localhost:5000
│   ├── Dockerfile                   # Vite build → nginx
│   ├── docker-compose.yml           # standalone frontend service
│   ├── nginx.conf                   # SPA fallback + /api proxy to backend:5000
│   ├── .dockerignore
│   └── .oxlintrc.json
├── backend/                         # Node.js + Express API (port 5000)
│   ├── src/
│   │   ├── index.js                 # app entry, health check, error handler
│   │   ├── config.js                # env loading
│   │   ├── db.js                    # SQL Server pool + tables, migration, slug index
│   │   ├── purchaseSchema.js        # dbo.PurchaseDocuments table/index bootstrap
│   │   ├── payrollSchema.js         # dbo.PayrollDocuments table/index bootstrap
│   │   ├── slug.js                  # company name → URL-friendly slug
│   │   ├── middleware/auth.js       # JWT verification
│   │   └── routes/
│   │       ├── auth.js              # register / login / me
│   │       ├── products.js          # per-company products & catalogue bootstrap
│   │       ├── purchases.js         # purchase documents bootstrap + CRUD
│   │       ├── payroll.js           # 30 payroll/HR entities bootstrap + CRUD, numbering, validation
│   │       └── company.js           # GET/POST/PUT /api/company + per-company settings routes
│   ├── .env                         # local settings (not committed)
│   ├── .env.example
│   ├── Dockerfile                   # Node 22 + ODBC Driver 18
│   ├── docker-compose.yml           # standalone backend service
│   ├── .dockerignore
│   └── package.json
├── docker-compose.yml               # full stack (backend + frontend)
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
- `Manage Financial Years` (and the financial-year card itself) — "Settings & configuration" →
  opens **Settings → Company Profile → Financial Year** tab directly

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

- Icon rail: Favourites, Dashboard, **Sales** (invoices), Purchases, **Payroll**, Customers,
  Expenses, Calculator, Products, Settings, plus Profile and Help at the bottom (becomes a
  slide-in drawer with backdrop ≤900px; collapsible on desktop).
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
  - **Purchases** - grouped as **Dashboard** (Dashboard), **Requisitions** (Purchase
    Requisitions), **Sourcing** (Requests for Quotation, Vendor Quotations, Quotation
    Comparison), **Orders** (Purchase Orders), **Receiving** (Goods Received Notes, Purchase
    Returns), **Bills** (Bills, Recurring Bills, Import a Document), **Payments** (Purchase
    Payments), **Adjustments** (Debit Notes) and **Reports** (Purchase Report, Purchase by
    Product, Purchase by Vendor, Purchase By Branch, Expense By Vendor, Expense by Employee,
    Vendor Outstanding, Vendor Advances). **Quick actions** is pinned at the bottom of the
    panel (the menu groups scroll above it) with New Requisition, New RFQ, New Purchase Order,
    New GRN and New Bill, each opening its New form directly.
  - **Payroll** — grouped as **Dashboard**, **People & Organisation** (Employees, Departments,
    Designations, Work Shifts, Shift Requests, Promotions, Transfers), **Payroll** (Salary
    Components, Salary Structures, Run Payroll, Salary Payments & Slips, Salary Advances,
    Earnings Details, Statutory Payments, PF & ESIC Returns), **Attendance** (Attendance
    Overview, Bulk Mark Attendance, Biometric Devices), **Leave & Holidays** (Leave Types, Leave
    Allocations, Leave Applications, Holidays), **Compliance** (Principal Employers, Work
    Orders, Workers Comp Policies, Tax Forms), **Recruitment** (Job Openings, Applicants,
    Applications, Kanban Board, Recruitment Stages, Schedule Interview, Interview Calendar,
    Notification Preferences) and **Reports** (Payroll Summary, Salary Register, Attendance
    Report, Leave Report, Statutory Report, Recruitment Report, Compliance Report). Quick
    actions: Add Employee, Run Payroll, Record Salary Payment, Apply Leave, Schedule Interview.
  - **Customers, Expenses, Products** — Dashboard item, section documents/parties/catalogue and
    quick actions.
  - **Calculator** — Basic Calculator (opens the calculator popup), GST Calculator, TDS
    Calculator.
  - **Settings** — the 33 settings sections themselves, grouped as I. Company,
    II. Customization, III. Print and Integrations, with `Search settings...` and a fitting icon
    beside each section. Selecting a section opens it directly in the main content area — there is no
    second sidebar inside the Settings view; the active section stays highlighted in the fly-out.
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
  log-out button. **Settings** opens the full Company Settings module (33 sections, see below).
  The **Purchases**, **Payroll** and **Settings** modules and their reports are fully built (see
  below); remaining sections (Invoices, Customers, Expenses, Bank Accounts, Journal Entries,
  Payments, Opening Balances, Team, etc.) are styled placeholder pages for now.
- The active company and session survive refresh: the last selected company id is stored in
  `localStorage` and falls back to the user's first company if it no longer exists.

### Purchase module

All purchase views live under the **Purchases** rail icon. The fly-out is grouped as
**Dashboard**, **Requisitions**, **Sourcing**, **Orders**, **Receiving**, **Bills**, **Payments**,
**Adjustments** and **Reports**; its menu body scrolls while **Quick actions** stays fixed at the
bottom with **New Requisition**, **New RFQ**, **New Purchase Order**, **New GRN** and **New Bill**,
each opening the matching New form directly.

Every New form shows a reference-style header mask (`PR-XXXXXX`, `RFQ-XXXXXX`, `PO-XXXX`,
`GRN-XXXXXX`, `BILL-XXXXXX`) with a "number auto-assigned on save" subtitle (or "Create a new
bill" for bills); the server allocates the real `PREFIX-0001` number on first save and the saved
number is shown afterwards. Forms include inline validation errors, searchable product/vendor
pickers, live currency calculations, a sticky summary footer and Cancel / primary save actions.
Documents are saved per user + active company (`X-Company-Id`) to SQL Server
(`dbo.PurchaseDocuments`), survive reloads, and sync through `/api/purchases`. Lists keep their
search/filter toolbar, KPI cards, real-data tables and empty states, and open saved records for
editing with a **Back** button.

- **Purchase Requisition** (`New Purchase Requisition #`, mask `PR-XXXXXX`) — `AI Scan`, `Cancel`,
  `Create Requisition`; Requested By (defaults to the signed-in user), Department, Priority,
  Required Date, Purpose, `Hide Maritime Details` toggle (Vessel Name, Voyage Number, Port of
  Delivery) and Currency. Items toolbar `Ctrl+S Save` / `Alt+N New Row`, `Add Item`, `Sync`;
  columns Item, Preferred Vendor, QTY / Unit, Price and Total with `Net Amount + Tax`; Notes;
  Requisition Summary (Subtotal, Total Items, Est. Total); sticky footer
  `Items · Qty · Est. Total`.
- **Request for Quotation** (`New RFQ #`, mask `RFQ-XXXXXX`) — `Cancel`, `Create RFQ`; RFQ Number,
  Title, Linked PR (autofills currency and items), Issue Date, Response Deadline, Incoterm,
  Payment Term, Delivery Term, Currency, `Hide Maritime Details` (Vessel Name, Voyage Number,
  Port of Delivery), Select Vendors multi-select with `Add Vendor`, Items (`Alt+N New Row`,
  `Add Item`; Item, QTY, Unit, Target Price, Total with `Est. Amount`), Notes, RFQ Summary,
  Terms & Conditions and sticky `Items · Qty · Est. Total` footer.
- **Vendor Quotation** (`VQ-0001`) — read-only Quotation #, Vendor, Linked RFQ, Quotation Date,
  Valid Until, Lead Time, Incoterm, Payment Terms, Currency, Maritime (Vessel, Voyage #, Port of
  Delivery), Items (Item, Qty, Unit, Unit Price, Tax %, Disc %, Total), Notes & Summary
  (Subtotal, Total Discount, Total Tax, Total Items, Grand Total).
- **Quotation Comparison** — pick the RFQ to compare; vendor cards show Vendor Name,
  Quotation #, price badge (Lowest Price / % Higher), Total Quote, Payment, Valid Until and
  Status. Clicking a card activates that quote and the item table compares each product's
  Unit, Quantity, Vendor Quote Price, Vendor Item Total and Savings against the RFQ target,
  with a Grand Total footer.
- **Purchase Order** (`New Purchase Order #`, mask `PO-XXXX`) — `AI Scan`, `Cancel`, `Save Order`
  menu with **Save as Draft** ("Save without finalizing"), **Save as Pending Approval**
  ("Pending approval") and **Save as Ready** ("Finalised — can be received or billed"); Supplier
  / Vendor, Customer, Salesperson, Order Date, Delivery Days, Expected Delivery, Reference,
  Payment Term, Currency, Delivery Term and `Hide Discount` toggle. Items toolbar `Ctrl+S Save` /
  `Alt+N New Row`, `Add Item`, `Sync`; columns S.No, Item, QTY, Unit, Price, Discount and Total
  with `Net + Tax - Disc`; Items Total excluding shipping & charges with `Add row`; Notes and
  rich-text Terms & Conditions (Bold / Italic / Underline / lists / Clear / Code); Order Summary
  with Subtotal, Tax, Discount (% / amount), Add Charge and Total; sticky `Items · Qty · Total`
  footer.
- **Goods Received Note** (`New GRN #`, mask `GRN-XXXXXX`) — `Cancel` and `Save GRN` menu
  (**Draft**, **Inspected**, **Accepted**, **Partial**, **Rejected** with their hints). When no
  purchase orders exist it shows `There are no purchase orders yet` with a
  `Create a purchase order` action; otherwise Purchase Order, Received Date, Delivery Note#,
  Warehouse and `Hide Maritime / Shipping Details` (Vessel Name, Voyage#, Port of Receipt,
  Container#). Received Items load from the selected PO (Product, UOM, Ordered, Pending,
  Received, Accepted, Rejected, Batch No, Expiry, Reason) with validation that
  Accepted + Rejected ≤ Received, auto-fill of Accepted from Received, Notes, Receipt Summary
  (Total Ordered / Received / Accepted / Rejected / Fulfillment) and sticky footer. Toolbar
  shortcut is `Ctrl+S Save`.
- **Purchase Return** (`PRN-0001`) — read-only Return #, Purchase order (autofills vendor,
  items and prices), Vendor, GRN (autofills accepted quantities and item reasons), Return Date,
  Return Reason, Credit Note #, Items (Product, Return Qty, Unit Price, Total, Reason), Notes.
- **Bills** (`New Bill #`, mask `BILL-XXXXXX`, editable `Vendor's Bill No.`) — `AI Scan`,
  `Cancel`, `Save Bill` menu with **Save & Record Payment** ("Save and mark as paid") and **Save
  as Draft** ("Save without finalizing"); Vendor / Supplier, Invoice Date, Due Date, Payment
  Term, Reference, Currency, Reverse Charge, E-Commerce GSTIN, `Show Discount` and
  `Set Selling Price` toggles; items toolbar `Ctrl+S Save` / `Alt+N New Row`, `Add Item`, `Sync`,
  `Import Excel`; columns S.No, Item, Qty, Unit, Price, Total with `Net Amount + Tax`; below-table
  `Add row`, `Sync`, `Import Excel` and `Files`; Notes; Bill Summary (Subtotal, Discount % / ₹,
  SGST + CGST, Add Charge, Round Off, Total); Attachments (up to 5 files: PDF, PNG, JPG, DOC,
  XLS, max 10 MB); `Add payment` (Payment Notes, Amount, Mode) and `Mark as fully paid`; sticky
  footer `Items · Qty · Tax · Total Amount · Includes SGST + CGST`. Save & Record Payment
  creates/updates a linked Purchase Payment (defaulting to the full total when the amount is
  blank); Save as Draft saves a Draft bill. Payment status (Draft / Unpaid / Partial / Paid /
  Overdue) is derived from payment allocations and due dates.
- **Recurring Bills** (`RB-0001`) — list with Vendor, Frequency, Next Date, Amount, Status
  badge (derived Overdue / Due Soon) and Actions; form for Vendor, Frequency, Next Date, Amount,
  Status (Active / Paused) and Notes.
- **Import a Document** — **Supplier Data File** drag/drop upload (CSV or JSON, 2 MB max),
  expected-columns help, CSV template download, validated preview table (valid / error rows)
  and bulk creation of draft bills from valid rows.
- **Purchase Payments** (`PAY-0001`, read-only Payment Number) — Paying for segmented tabs
  (Bills / Open Balance / Advance), Payment Date, Vendor, Payment Mode tile selector, Reference,
  Notes, Supporting documents upload, Allocation & Open Bills table (Amount Paid, Settled,
  Unallocated / Advance, Bill, Due Date, Status, Total, Due, Settle) with oldest-due auto
  allocation and read-only open balance / advance modes.
- **Debit Notes** (`DN-0001`, editable visible `Debit Note #`) — `Save Debit Note` menu
  (**Save as Draft**, **Save Debit Note**, **Save & Record Payment**), Vendor, date,
  Reference#, Against Invoice, Currency, Reason + description, Items, Tax & Compliance, Vendor
  Notes + Subtotal + Total Debit, Attachments and Mark as fully paid.

Draft saves are lenient on required fields; final statuses (PO Ready / Pending Approval, GRN
non-Draft, Bill Save & Record Payment) validate required fields and line items. `AI Scan` and
`Import Excel` on PR, PO and Bill read CSV / TXT / TSV item files (unsupported extensions show a
toast). Bills, Debit Notes, Recurring Bills, Purchase Payments and Import a Document live under
**Bills**, **Adjustments** and **Payments** in the Purchases fly-out.

### Purchase reports

Every report renders in the main content area with real-data calculations, proper empty states
and no tutorial links. **Save report** stores the current filters as a per-company preset in
`localStorage`; **Print** calls `window.print()`; **Export** opens the menu `Excel (.xlsx)`,
`CSV`, `PDF (landscape)` and generates the file fully client-side (CSV with BOM, minimal OOXML
`.xlsx` workbook, and a landscape print window). Purchase Report excludes Draft bills, uses
vendor bill numbers when present (falling back to the system `BILL-xxxx` number) and values
everything from saved bills, payments and GRNs.

- **Purchase Report** — header `Purchase Report` / "View and analyze your purchase spending";
  toolbar **Period** (default `This Month`; This Month, Last Month, Last 3 Months, Last 6 Months,
  This Year, All Time), **Filters** (payment status, vendor, clear), **Save report**, **Print**,
  **Export**; tabs **Summary** and **Purchase Register**. KPI rows: Total Bills (with draft
  excluded count), Total Purchases (Tax), Total Paid, Total Due; Paid Bills, Partially Paid
  Bills, Unpaid Bills. Summary cards: Monthly Trend (last 6 months), Purchases by Payment Status
  (Paid / Partially paid / Unpaid counts + amounts), Top 10 Vendors, Purchases by Product (Top
  20; `# | Product | Qty | Bills`), Purchases by Tax Rate (`Tax Rate | Bills | Taxable | Tax`)
  and Payments by Mode. **Purchase Register** tab shows confirmed bill rows with columns Bill #,
  Vendor, Invoice Date, Due Date, Status, Reference, Total, Paid, Due, search and status filter
  and a grand totals footer; empty states cover no activity, no bills in the register and empty
  charts/cards.
- **Purchase by Product** — KPIs (Products Purchased, Total Quantity, Purchase Value, Top
  Category), Top 5 Product, Monthly Product Purchases (6 Month), Purchase by Category, Category
  Summary and Product Purchase Details.
- **Purchase by Vendor** — KPIs and Vendor Purchase Details (bills, items, purchase value, paid,
  outstanding, avg bill, last purchase).
- **Purchase By Branch** — Branch Purchase Details valued from Accepted / Partial GRN items at
  linked PO prices.
- **Expense By Vendor** — header `Expense by Vendor` / "Analyze expenses grouped by vendor";
  **Save report**, **Print**, **Export**; filters Start Date, End Date, Category dropdown,
  Apply/Clear; KPIs Total Vendors, Total Expenses, Total Amount, Total Tax; Expense by Category,
  Monthly Expense Trend (6-Month), and Expense by Vendor Detail (`# | Vendor | Expenses | Amount
  | Tax | Total (Incl. Tax) | First Expense | Last Expense`) with a Grand Total row; empty state
  `No expense data` / "Try adjusting the date range or category filter." Line-level expenses
  come from confirmed bills with bill-level discount, charges and round-off allocated across
  lines.
- **Expenses by Employee** — header `Expenses by Employee` / "What was spent by or for each
  employee — a technician's petrol, for example"; **Save report**, **Print**, **Export**; filters
  From, To, Category, Employee, Description has, Apply, Reset; KPIs Total spent, Expenses,
  Employees, Not linked to employee (amount + count); Employee Expense Details, Expense by
  Category and Monthly Expense Trend; empty state `No expenses in this period` / "Try other
  dates, or clear the category and description filters." It combines confirmed bill lines and
  unbilled non-Draft purchase orders, linking employees through bill salesperson / employee /
  requestedBy or through the bill's linked PO (by id, PO number or reference) without
  double-counting linked POs, with an unlinked bucket for entries without an employee.
- **Vendor Outstanding** — open bills with paid / due amounts, overdue highlighting and
  vendor-wise balances.
- **Vendor Advances** — segmented **By Vendor** and **Movements** tabs built from payment
  advance / unallocated amounts.

### Payroll module

All payroll views live under the **Payroll** rail icon. Data is saved per user + active company
(`X-Company-Id`) in SQL Server (`dbo.PayrollDocuments`) and survives reloads. Lists include
search/filter toolbars, KPI cards, real-data tables, empty states, Edit/Delete actions and
inline validation; page forms return to their list or special view after save. The module
follows the Light / Dark / System theme and the responsive sidebar drawer on mobile.

- **Employees** — full employee form with Personal (name, code, email, phone with country code,
  date of birth, gender), Employment (joining date, department, designation, employment type,
  status), Statutory (PAN, UAN, PF/ESI details) and Salary & Payroll (annual CTC, effective
  date, salary expense/payable accounts) sections, a live monthly salary breakdown preview and
  quick-add Department/Designation modals. Employee codes are unique and auto-numbered
  (`EMP-0001`) or custom; CSV import creates multiple employees with a row-by-row result.
- **Organisation & People** — Departments and Designations (create/edit/delete, parent
  department mapping, required-field validation), Work Shifts, Shift Requests, Promotions and
  Transfers. Defaults include `09-12-2026`.
- **Salary setup** — Salary Components (name, type, country, display order, formula/condition,
  fixed amount) and Salary Structure builder with component rows, live CTC preview, currency,
  payroll frequency and description. Monthly preview uses Basic 50% of monthly CTC, HRA 20% of
  Basic, remaining allowances, employee PF 12% capped at ₹1,800, ESI 0.75% when gross ≤
  ₹21,000, professional tax ₹200 when gross > ₹15,000, and employer PF 12% + ESI 3.25%.
- **Run Payroll** — period defaults `01-12-2026` to `31-12-2026` with pay date `05-01-2027`;
  department/employee filters with Select All and validation requiring at least one employee.
  Generates Draft salary slips via PUT/POST, skips already-paid employees and existing Draft
  slips unless regeneration is selected, and navigates to Salary Payments & Slips when slips
  are created.
- **Salary Payments & Slips** — slip list (gross, deductions, net, Draft/Paid status) and
  payment list (`SPAY-0001`) with View/Edit/Delete. Record Salary Payment auto-fills Basic from
  the employee salary (e.g. 25,000 for a 6,00,000 CTC), supports Pay Period Month/Year,
  Payment Date, Type, Status and payment mode. Saving a **Paid** payment links the matching
  Draft slip and marks it Paid; deleting that payment reverts the linked slip to Draft
  (`paidPaymentId: null`).
- **Salary Advances & Earnings Details** — advance form (employee, date, amount, status, type,
  recovery type, reason, payment mode, reference) and earnings form with rate/base/calculated
  amount and date.
- **Statutory Payments & PF & ESIC Returns** — record PF/ESI/PT/TDS challans; PF & ESIC
  Returns defaults to December 2026, shows employee contributions and supports **Download ECR
  (.txt)**, **Export Excel (.xlsx)**, **Export CSV** and **Print**.
- **Attendance** — Attendance Overview defaults to `09-12-2026` with weekly/monthly grid,
  department/shift/status filters, search, CSV export, click-to-edit day cells (Save/Update
  Attendance modal with status, check-in, check-out, notes) and Clear Entry. Bulk Mark
  Attendance supports date default `09-12-2026`, Mark All Present, per-row status/check-in/out/
  notes and upserts by employee + date.
- **Leave & Holidays** — Leave Types, Leave Allocations, Apply Leave and Holidays modals.
  Apply Leave defaults `09-12-2026` to `10-12-2026` (2 days, Pending) and supports
  Approve/Reject actions; Holiday defaults to `25-12-2026`.
- **Compliance** — Principal Employers, Work Orders, Workers Comp Policies (carrier, policy
  number, rate per 100, dates) and Tax Forms (country, form type, fiscal year, period, employee).
- **Recruitment** — Job Openings (rich-text description, required validation), Applicants,
  Applications linked to applicant/job openings, Recruitment Stages modal, Kanban Board with
  drag-and-drop between stages and list view, Schedule Interview (defaults Video Call / 60
  minutes, date-time validation) and Interview Calendar; saving an interview navigates to the
  calendar. Notification Preferences persist as a per-user/company singleton.
- **Watch Tutorial** — quick walkthrough modals are available on Run Payroll, Statutory
  Payments, PF & ESIC Returns, Attendance Overview, Biometric Devices, Kanban Board,
  Recruitment Stages and Interview Calendar.
- **Reports** — Payroll Summary, Salary Register, Attendance Report, Leave Report, Statutory
  Report, Recruitment Report and Compliance Report. Each renders real-data KPIs/tables and
  supports Print, Export CSV, Export Excel and Export PDF (landscape print window). Payroll
  Summary prevents double-counting employer contributions; Salary Register merges generated
  slips with unlinked manual salary payments; Statutory Report includes employee-wise
  statutory dues plus recorded challans.

### Company Settings module (33 sections)

Opened from the **Settings** rail icon → pick a section in the sidebar fly-out (for example
**Company Profile**). The navigation lives in that fly-out only — the content area renders
just the selected section, full width, with no second sidebar. The module is dark-theme-native,
follows the Light / Dark / System preference, and works on desktop (sidebar fly-out with search)
and mobile (`Settings section` dropdown at the top of the content, plus the fly-out when the
drawer is open). Every section saves per company to SQL Server (`dbo.CompanySettings`, one JSON
document keyed by section, auto-created by `db.js`) through `SettingsProvider`; `localStorage`
acts as an instant per-company cache that is hydrated from the server when the module opens, and
device-only settings from before server persistence are migrated up. Each save also appends an
entry to the company's audit log (shown in **Change History**). Core company details (name,
phone, WhatsApp, GSTIN) are saved to `dbo.Companies` via `PUT /api/company/:id` and prefill the
Company Profile page from the existing company record. Sections are grouped exactly as below
(letters match the navigation):

- **I. Company**
  - **A. Company Profile** — 6 tabs (General, Address, Owners & directors, Branding, Financial
    Year, Danger Zone), Cancel / Save Changes, Profile Completion banner with a tip banner and
    live recalculation as fields are filled. Existing company details (name, phone, WhatsApp,
    GSTIN) prefill from `dbo.Companies`; saved profiles hydrate from the server. Danger Zone
    resets the company's settings. The Financial Year tab hosts the same 2026-2027 /
    `01 Apr 2026 – 31 Mar 2027` year that the top bar links to.
  - **B. Currency Settings** — Save Changes, Default / Base Currency dropdown (`INR - Indian
    Rupee (₹)`), and the full 151-currency catalogue in the supplied order with only INR enabled
    by default. Each row shows a drag handle (HTML5 drag-and-drop plus Arrow Up/Down keyboard
    reordering), ordinal number, symbol, `CODE — Name`, `Default` badge on the base and an enable
    switch (no selection checkbox). Saved order/state persists to SQL Server and hydrates; older
    saved rows migrate into the 151-currency catalogue.
  - **C. Payroll – PF & ESI** — Save Settings; statutory registrations (EPFO / ESIC) with helper
    text, PF & ESI charged on / day's pay basis, day rate divisor with example, overtime and Loss
    of Pay rules, late arrival penalty, salary advance recovery and payslip email with the
    specified helper texts, and the `What these are used for` info alert.
  - **D. Payment and Delivery Terms** — `+ Add` payment terms table (9 seeded terms, rule text,
    default checkmark / `—`, Active `Yes`, Edit/Delete, add/edit modal), Delivery Terms (6
    Incoterms) and Delivery Days (5 options) with star default, inline Edit/Delete and quick-add
    input + `+` icon button.
  - **E. Troubleshoot** — Last scan `9 Dec 2026, 05:59 pm`, Checks Passed `14`, With Issues `0`,
    Critical `0`, Total Findings `0`, and 14 diagnostic checks with description sub-text,
    Result details and re-run scan.
  - **F. Users & Roles** — seat cards Users `1 / 3`, Auditors `0 / 1` and Current Plan `Trial`
    with `Upgrade plan →`, member table (Actions column uses a link-icon action that opens the
    invitation modal — no clipboard copy), **Invite Team Member** modal (Role dropdown defaulting
    to `Employee - …`, Select Employee search with `No employees found` empty state, password
    checkbox with helper, two-line banner, Cancel / Send Invitation), **Invite Auditor** modal
    (Name, Email Address, password checkbox, banner, Cancel / Send Invitation), history modal,
    search / role / status filters, custom roles in the role dropdowns, pagination.
  - **G. Roles and Permissions** — built-in role summary cards, Create Role modal with
    permission counter (`0 of 245 permissions selected` → `x of 245 permissions selected`),
    presets Billing User / Purchase User / Manager, 18-module permission matrix with ✓ / — role
    columns, search/filter, Expand All / Collapse All, and custom role persistence.
  - **H. Modules** — `5 of 26 modules enabled`, 5 core modules with **Configure** modal (e.g.
    Configure Sales: 10 groups, 62 toggles, `62 of 62 Sales menus enabled`), 21 free extra
    modules, Staff & Support Menus and About Module Management note.
  - **I. Terminology** - Save Terminology
    (async, with sync-failure toast), 7 industry presets with Reset to defaults, and 7 entity
    terminology singular/plural pairs.
  - **J. Service Locations** - list-first page with **Show Filters**
    (search, Type, Status) and **+ Add Location**; empty state `No locations yet` /
    `Add test centers, pickup points, or office locations.` / **+ Add First Location**; saved
    locations table with Edit and Delete. Adding or editing opens a sub-view (`← Back`) with
    Basic Information (Name, Code, Type, Phone with country code, Email), Address (search
    autocomplete, Detect location, read-only Country, State, City, Area, PIN Code, Street Address)
    and Settings (Sort Order, Active checkbox, Notes) with Create Location / Save Changes /
    Cancel.
  - **K. Change History** — Blocked Attempts and Export CSV, filters (Search, Record type,
    Action, User, Field changed, From, To, Include re-imports that changed nothing, Apply) and
    audit table whose Record ID is a link that opens the audit log modal.
  - **L. AI Drafts** — how AI changes are confirmed, empty state for pending drafts.
- **II. Customization**
  - **A. Tags** — tag cards, search, Create/Edit Tag modal with colour picker.
  - **B. Custom Tags** — 8 entity tabs (Employees is the initial tab; Products, Customers,
    Employees, Vendors, Company, Bookings, Contacts, Leads) with seeded fields `Warranty Period`
    (`warranty_period`) under Products and `Employee Code` (`employee_code`) under Employees;
    add/edit/delete/reorder with a real drag grip plus Move up / Move down buttons.
  - **C. Employee Settings** — onboarding (including `Ask employees to complete their profile
    (on invitation)`), SMS gateway, salary currency, PI/PL policies and the profile requirements
    matrix; single footer Save with async sync feedback.
  - **D. Tax Settings** - GST 0% / 5% / 12% / 18% / 28%
    slabs and add/edit modal (Name, Code, Rate %, Description, Compound Tax, Active).
  - **E. Payment Modes** - 5 seeded modes (Cash, Bank Transfer, UPI,
    Cheque, Credit Card), add/edit modal with searchable linked account and default star.
  - **F. Charge Types** — 3 seeded charge types (Transport Charges, Courier Bills,
    Loading / Unloading Charges) with Edit and Delete actions only.
  - **G. Payment Reminders** — Automatic Payment Reminders toggle (off by default) with
    Total Reminders Sent / This Month / Failed metric cards.
  - **H. Reminders** — Statement of account accordion (off by default: Disabled), channels,
    schedule, options, the optional note, due threshold and reply-to settings.
  - **I. Tracking Category** — list with empty state plus a form view (`← Back`) to create a
    category with options.
  - **J. Invoice Settings** — 4 tabs:
    - *Invoice Numbering* — 20 document types, per-document **Configure** sub-view with live
      number preview and Back to List, plus Invoice Series card and add-series modal.
    - *Invoice Settings* — 24 workflow toggles, column grid toggles and Tax & Pricing Defaults.
    - *Signatures* — default-on-challans toggle, empty state, **Add New Signature** modal with
      Draw / Type / Upload methods and default signature choice.
    - *Notes & Terms* — rich-text notes, 9 document pills and 4 quick templates.
  - **K. Inventory Settings** — batch & expiry tracking, stock control, two discount calculation
    methods (`Discount before Tax (GST Standard)` and `Discount on Total / MRP (Pharma/Retail)`),
    valuation notes and a jump to Product Settings.
  - **L. Product Settings** — product form field toggles and `Defaults for new products` (12
    default fields).
  - **M. Email Configuration** — Calendar & Email Sync card with **Connect Now** modal (provider
    pick, privacy options), current provider and 6 email providers (Laabam Default Email, Custom
    SMTP, ZeptoMail, SendGrid, Microsoft Outlook, Gmail).
  - **N. Workflow Rules** — rule builder (trigger, conditions, `*Actions (required)`) with empty
    state.
- **III. Print**
  - **A. Print Configurations** - 17 document modules, global print toggles,
    Add / Edit Print Configuration modal with Copy Settings blocks (up to 5 copies, per-copy
    label, template, paper, title, footer, orientation) and a live document preview.
  - **B. Print Templates** - gallery of 6 seeded templates (`Use / Edit` on
    every card) and a template editor with Blocks / Fields / Table / Bill fields tabs, merge tags,
    live canvas, Preview, AI Design and **Save Template**.
- **Integrations**
  - **A. Third Party Integrations** - metrics Connected 0 / Available 14 /
    Syncing 0 / Errors 0, searchable & categorised provider cards (14 Ready, plus Beta / Coming
    Soon entries) and a connect modal for Ready providers.
  - **B. API Keys** - company slug, 10 REST endpoint cards + SMS endpoint
    card, SMS/DLT accordion, existing keys table (rate limit per minute) and **Create API Key**
    modal with 8 permission groups / 32 permissions (`0 / 32`) and Rate Limit default `100`.
  - **C. Laabam Agent** - version `v1.1.19`, Download, deployed agents list
    (empty state) and the 3-step Deploy New Agent wizard (Select Platform → Configure → Install).
  - **D. Connected Devices** - Devices / Online Now / Mobile / Desktop
    metrics, Location tracking toggle, empty state and IP vs GPS note.
  - **E. Payment Gateways** - INR warning banner, 5 providers (Stripe,
    PayPal, Razorpay, FacePOS, Square) and a configure sub-view (e.g. Configure PayPal) with masked
    credentials, webhook URL `https://laabam.app/api/v1/storefront/<slug>/webhook/paypal`,
    test-mode toggle, currency pills, Test connection and Save & Activate.

Settings, Purchase and other non-Payroll screens show no tutorial links or placeholder tutorial
content; every page renders only real controls and data. The Payroll module provides a **Watch
Tutorial** walkthrough modal on the eight views listed above (Run Payroll, Statutory Payments,
PF & ESIC Returns, Attendance Overview, Biometric Devices, Kanban Board, Recruitment Stages and
Interview Calendar).

In-app jumps: `window.dispatchEvent(new CustomEvent('lb-goto-section', { detail: '<section-id>' }))`
switches sections; Inventory Settings uses it to jump to Product Settings.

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

## Docker

Docker files live in the repository root, `backend/` and `frontend/`:

| File | Purpose |
| ---- | ------- |
| `docker-compose.yml` (root) | Full stack — `backend` + `frontend` on a shared network |
| `backend/Dockerfile`, `backend/.dockerignore` | Node 22 (Debian bookworm) + Microsoft ODBC Driver 18 + `npm ci --omit=dev` |
| `backend/docker-compose.yml` | Runs just the API on port 5000 |
| `frontend/Dockerfile`, `frontend/.dockerignore` | Multi-stage Vite build → nginx (`frontend/nginx.conf` proxies `/api` to `backend:5000`) |
| `frontend/docker-compose.yml` | Runs just the frontend on port 5173 (expects a backend on the host at port 5000) |

**Full stack (recommended):**

```bash
# from the repository root
docker compose up -d --build
docker compose logs -f
# open http://localhost:5173   (API health: http://localhost:5000/api/health)
```

- `backend/.env` must exist (copy from `backend/.env.example` and fill the DB + JWT values);
  it is passed to the container at runtime via `env_file` and is excluded from the image by
  `.dockerignore`.
- `CLIENT_ORIGIN` in `backend/.env` must match the URL you open in the browser
  (default `http://localhost:5173`). To use other host ports, set `FRONTEND_PORT` /
  `BACKEND_PORT` (e.g. in a root `.env`) and update `CLIENT_ORIGIN` accordingly.
- `VITE_API_URL` defaults to `/api`; nginx forwards `/api/*` to `http://backend:5000` inside the
  compose network, so the browser only talks to the frontend origin (no CORS needed).
- The SQL Server database is hosted externally, so no database container is required.

**Single service:**

```bash
cd backend  && docker compose up -d --build     # http://localhost:5000
cd frontend && docker compose up -d --build     # http://localhost:5173 (proxies /api to host:5000)
```

Stop everything with `docker compose down` (run in the same folder you started it from).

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
| PUT    | `/api/company/:id`   | same as POST (blank `mobileNumber` keeps the saved number)         | Bearer | `{ message, company }` updated profile; 404 if not owned       |
| GET    | `/api/company/:id/settings` | –                                                           | Bearer | `{ settings, updatedAt }` for the company                      |
| PUT    | `/api/company/:id/settings/:key` | `{ value }` (key `A-Za-z` start, max 64 chars; value JSON ≤ 5 MB) | Bearer | `{ key, saved: true }` — transactional merge into the JSON doc |
| DELETE | `/api/company/:id/settings` | –                                                            | Bearer | `{ cleared: true }` — removes all saved sections for company   |
| GET    | `/api/products/bootstrap` | –                                                               | Bearer | `{ products, categories, units, vendors, warehouses, customers, salespersons }` for the active company |
| GET    | `/api/purchases/bootstrap` | –                                                              | Bearer | `{ requisitions, rfqs, quotations, purchaseOrders, grns, returns, bills, debitNotes, payments, recurringBills }` for the active company |
| POST   | `/api/purchases/:type` | document payload (JSON object); `:type` is `requisition`, `rfq`, `quotation`, `purchase_order`, `grn`, `return`, `bill`, `debit_note`, `payment` or `recurring_bill` | Bearer | 201 `{ document }` — server allocates `PREFIX-0001` atomically |
| PUT    | `/api/purchases/:type/:id` | document payload (JSON object)                               | Bearer | `{ document }` updated in place; preserves `docNumber`; 404 if not in scope |
| DELETE | `/api/purchases/:type/:id` | –                                                             | Bearer | `{ ok: true }` deleted; 404 if not in scope. Deleting a bill also deletes its recorded payment; deleting a payment reopens its linked bill. |
| GET    | `/api/payroll/bootstrap` | –                                                              | Bearer | Returns all 30 payroll entity arrays for the active company (`employees`, `departments`, `designations`, `shifts`, `shiftRequests`, `promotions`, `transfers`, `salaryComponents`, `salaryStructures`, `salarySlips`, `salaryPayments`, `salaryAdvances`, `earningsDetails`, `statutoryPayments`, `leaveTypes`, `leaveAllocations`, `leaveApplications`, `holidays`, `attendance`, `biometricDevices`, `principalEmployers`, `workOrders`, `workersCompPolicies`, `taxForms`, `jobOpenings`, `applicants`, `applications`, `recruitmentStages`, `interviews`, `notificationPreferences`) |
| POST   | `/api/payroll/:type` | document payload (JSON object) | Bearer | 201 `{ document }` — server allocates the type prefix number atomically (`EMP`, `DEPT`, `DESG`, `SHF`, `SHR`, `PRO`, `TRF`, `COMP`, `STR`, `SLIP`, `SPAY`, `ADV`, `EARN`, `STP`, `LVT`, `LVA`, `LVR`, `HOL`, `ATT`, `BIO`, `PE`, `WO`, `WC`, `TAX`, `JOB`, `APP`, `JAPP`, `STG`, `INT`, `NP`) |
| PUT    | `/api/payroll/:type/:id` | document payload (JSON object) | Bearer | `{ document }` — merges incoming payload with stored JSON (send `null` to clear a field), preserves `docNumber`; 404 if not in scope |
| DELETE | `/api/payroll/:type/:id` | – | Bearer | `{ ok: true }` deleted; 404 if not in scope |

Company object: `{ id, name, slug, mobileCountryCode, mobileNumber, hasGstin, gstin, createdAt }`.
Settings live in `dbo.CompanySettings` (`company_id` PK/FK → `Companies` ON DELETE CASCADE,
`settings NVARCHAR(MAX)` JSON keyed by section, `updated_at`).
Purchase documents live in `dbo.PurchaseDocuments` (`id` identity PK, `user_id`, `company_id`,
`doc_type`, `doc_number`, `status`, `payload_json` with the full form payload, `created_at`,
`updated_at`; indexed by `IX_PurchaseDocuments_Scope` on `(user_id, company_id, doc_type,
updated_at DESC)`). Document numbers use prefixes `PR`, `RFQ`, `VQ`, `PO`, `GRN`, `PRN`,
`BILL`, `DN`, `PAY` and `RB`; bills and debit notes also persist editable visible numbers
(`billNumber`, `debitNoteNumber`) in `payload_json`. `POST` ignores any payload `docNumber` and
allocates the next server number inside a serializable transaction (so concurrent creates never
reuse a number); `PUT` preserves the stored `doc_number`. Purchase and product/schema routes are
scoped by `Authorization: Bearer` and optional `X-Company-Id`; a malformed `X-Company-Id` is
rejected with 400 and a company not owned by the user with 403. Purchase `POST`/`PUT` reject
non-object bodies and non-string/over-long statuses (`status` max 40 chars).

Payroll documents live in `dbo.PayrollDocuments` (`id` identity PK, `user_id`, `company_id`,
`doc_type`, `doc_number`, `status`, `payload_json`, `created_at`, `updated_at`) with the same
company scoping rules (malformed `X-Company-Id` → 400, unowned company → 403, missing/out-of-
scope record → 404, duplicate employee code → 409). Required fields, DD-MM-YYYY dates, PAN/UAN
formats, employee email/phone, biometric IPv4/port, salary advance amount and interview date-
time are validated on the server; `notification_preferences` is a singleton per user/company.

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
| `lb_settings_<companyId>_<key>` | Per-company JSON value for one Settings section (e.g. `lb_settings_3_companyProfile`, `lb_settings_3_customFields`); keys are listed in `SETTING_LABELS` in `settings/store.js` |
| `lb_audit_<companyId>`     | JSON array of audit entries (max 250: when, user, action, record type/id, summary) appended whenever a setting changes; rendered by Change History |

`lb_token` and `lb_company_id` are cleared on sign out; the theme preference, hidden dashboard
sections, pinned menu items, per-company settings and audit logs are kept per browser.

## Notes

- In production, build the frontend with `npm run build` (inside `frontend/`) and serve `dist/`
  behind your web server, keeping `/api` pointed at the Node server.
- The JWT is stored in `localStorage`. For higher-security production setups, switch to an
  `httpOnly` cookie.
- The financial year (`2026-2027`, `01 Apr 2026 – 31 Mar 2027`) is computed from the current
  date.
- Do not add fake, trial/expiry or tutorial/placeholder filler UI — only real data and working
  actions belong in the app.
- Dashboard, Profile, Settings (all 33 sections), Products and the Purchase module (Purchase
  Requisitions, Requests for Quotation, Vendor Quotations, Quotation Comparison, Purchase
  Orders, Goods Received Notes, Purchase Returns, Bills, Debit Notes, Recurring Bills, Purchase
  Payments, Import a Document, Purchase Report, Expense by Vendor, Expenses by Employee and the
  remaining product/vendor/branch/outstanding/advances reports) are fully built; remaining
  sections (Invoices, Customers, Expenses, Bank Accounts, Journal Entries, Payments, Opening
  Balances, Team, etc.) are attractive placeholder pages ready to be wired to real data.
- Settings and the audit log persist per company to SQL Server (`dbo.CompanySettings`), with
  `localStorage` as an instant cache; purchase documents persist in `dbo.PurchaseDocuments`.
