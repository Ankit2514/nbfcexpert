# NBFCEXPERT

Lead site for [nbfcexpert.in](https://nbfcexpert.in). It introduces the compliance desk and collects enquiries from NBFCs, fintechs, DSAs, and small finance companies.

Services covered (6 lines): RBI & NBFC compliance (RBI returns, DNBS filings, Fair Practice Code, outsourcing guidelines, internal policies), credit bureau reporting (CIBIL, CRIF High Mark, Equifax, Experian, data validation & reconciliation), CERSAI (registration, security interest, modification & satisfaction, compliance support), CKYC (registration, KRA support, KYC data upload, record maintenance), loan documentation (loan agreements, ICD agreements, board resolutions, regulatory formats), and MIS & Excel (RBI return formats, compliance dashboards, portfolio MIS, audit data preparation).

## Design & UX

Premium interactive static site (no build step): blue-teal gradient theme, light/dark mode (saved on device), glass sticky header with scroll progress, scroll-reveal + animated counters, live compliance-console hero, interactive service explorer (tabs), 10-second service finder, clickable process steps, FAQ accordion, service search on the services page, form progress + live validation, toast notifications, back-to-top and a mobile sticky CTA. Respects `prefers-reduced-motion`.

## Leads & auto mail

Enquiry forms POST to FormSubmit (`CONFIG.formEndpoint` in `js/main.js`) so:

1. **hello@nbfcexpert.in** receives the enquiry (with Ticket No)
2. The **visitor** gets an automatic confirmation email with their Ticket No

**Activate once:** the first live submission sends FormSubmit an activation mail to `hello@nbfcexpert.in` — open it and click Activate Form.

A copy of each brief (and anonymous page views) is also saved in that visitor’s browser (`localStorage`) for the on-device admin dashboard.

Upgrade to send mail *from* `hello@nbfcexpert.in` and power Admin → Send Email Update: deploy `backend/Code.gs` (see `backend/SETUP.md`) and paste the Web App URL into `formEndpoint`. **Never put Gmail app passwords in the public site.**

## Admin Dashboard

Open [`/admin/`](admin/index.html) (footer → **Admin Dashboard**). Admin passcode: `Gupta@2514` — change it in **Settings & Data** after login.

### 📱 Admin Mobile App (PWA)

The dashboard is an installable web app — no Play Store/App Store needed:

- **Download page:** [`/admin/app.html`](admin/app.html) — shareable link with a big **Install Mobile App** button, a QR code (scan from desktop with your phone), copy/share link, and Android/iPhone steps.
- **From the dashboard:** sidebar → **Install Mobile App**, or **Settings & Data → Admin Mobile App** (QR + copy/share there too).
- Installs with its own icon (`NBFC Admin`), opens full-screen, works offline for the last-loaded shell, and uses the same passcode. Powered by `admin/manifest.webmanifest` + `admin/sw.js` (bump `CACHE_VERSION` in `sw.js` when admin assets change materially).

- **Overview** — enquiry/visitor KPIs, conversion, 7/14/30-day traffic-vs-enquiries chart, service donut, pipeline by status, top pages & referrers, latest enquiries.
- **Enquiries** — full pipeline queue: every enquiry carries a **unique Ticket No** (e.g. `NBFC-20261203-A3F9K2`) — search by ticket, filter by status/service/source, sort, pagination, bulk select (set status, export, delete), detail drawer with Call / Email / WhatsApp actions, status + priority + internal notes, add-manually, export CSV/JSON, import JSON.
- **Confirmation & customer updates** — on enquiry, the enquirer gets a **confirmation email with the Ticket No** (auto-sent when the mail backend below is connected; until then the ticket is shown on the success screen with an “Email my confirmation” button). From the detail drawer, admin can **Send Email Update** to the customer directly from the panel — pick a template (Received / In Progress / Documents Needed / Call Scheduled / Completed / Custom), edit, send; the ticket + current status are added automatically, every send is logged in the internal note, and **Resend Confirmation** is one click. Without a backend, the same buttons open the admin’s email app with everything pre-written.
- **Visitors** — page views, unique sessions, pages/session, active sessions, traffic chart, device/browser split, top pages & sources, recent-visit log, clear-data control.
- **Services** — demand, new and converted counts per service line; click a card to filter the queue.
- **Calendar** — manage the public Compliance Calendar: live month preview, **Add / Edit / Delete** events with title, service, recurrence (monthly, quarterly Jan/Apr/Jul/Oct, annual, or one-off date) and description, search/filter, and reset-to-defaults. Events live in `js/calendar.js`'s shared store (`nbfc_calendar_events_v1`), so admin edits appear on `/calendar.html` in the same browser.
- **Settings & Data** — demo-data toggle, endpoint/email hints, passcode change, export/import/reset/wipe.

**How data flows today (static site, no backend):** enquiries submitted and pages viewed *in the same browser* appear as `LIVE`; clearly-labelled demo rows (`Demo`) let you explore the pipeline. This means the dashboard on your laptop does **not** yet see enquiries from other people’s devices.

**To go fully live (confirmation emails + one-click admin updates):** deploy the free, ready-made backend in [`backend/Code.gs`](backend/Code.gs) — a Google Apps Script that generates/keeps the Ticket No, emails the confirmation to the enquirer, notifies the admin, logs every enquiry to a Google Sheet, and sends admin updates from the panel:

1. [script.google.com](https://script.google.com) → New project → paste `backend/Code.gs` → set `ADMIN_EMAIL` (and optionally `SHEET_ID`).
2. Deploy → Web app → Execute as **Me**, access **Anyone** → copy the Web App URL.
3. Paste that URL as `formEndpoint` in `js/main.js` **and** in Admin → Settings & Data → *Form endpoint URL*, then commit/redeploy.

From then on: every website enquiry auto-emails the customer `“NBFCEXPERT — Enquiry confirmed [NBFC-…]”`, and **Send Email Update** / **Resend Confirmation** in the drawer deliver directly without opening a mail app. (Alternative: Formspree with its autoresponse enabled also works — the form already sends `ticket_id`, `_replyto` and `send_confirmation`.) Protect `/admin/` with real server-side auth (e.g. Cloudflare Access) before relying on it — the built-in passcode is a client-side gate only, and `robots.txt` already excludes `/admin/` from indexing.

## Preview locally

From this folder:

```bash
python -m http.server 8080
```

Open `http://localhost:8080`.

## Domain

The repository includes a `CNAME` file for `nbfcexpert.in`. After GitHub Pages is enabled, point DNS at the registrar:

- Apex `nbfcexpert.in`: A records to `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, and `185.199.111.153`
- `www.nbfcexpert.in`: CNAME to `ankit2514.github.io`

Confirm those addresses in GitHub’s Pages documentation before changing DNS. HTTPS for the custom domain appears after DNS resolves and GitHub provisions a certificate.

Add a phone number or office city in the footer and contact page when you have ones you want published. The site deliberately does not invent them.
