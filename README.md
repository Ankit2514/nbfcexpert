# NBFCEXPERT

Lead site for [nbfcexpert.in](https://nbfcexpert.in). It introduces the compliance desk and collects enquiries from NBFCs, fintechs, DSAs, and small finance companies.

Services covered (6 lines): RBI & NBFC compliance (RBI returns, DNBS filings, Fair Practice Code, outsourcing guidelines, internal policies), credit bureau reporting (CIBIL, CRIF High Mark, Equifax, Experian, data validation & reconciliation), CERSAI (registration, security interest, modification & satisfaction, compliance support), CKYC (registration, KRA support, KYC data upload, record maintenance), loan documentation (loan agreements, ICD agreements, board resolutions, regulatory formats), and MIS & Excel (RBI return formats, compliance dashboards, portfolio MIS, audit data preparation).

## Design & UX

Premium interactive static site (no build step): blue-teal gradient theme, light/dark mode (saved on device), glass sticky header with scroll progress, scroll-reveal + animated counters, live compliance-console hero, interactive service explorer (tabs), 10-second service finder, clickable process steps, FAQ accordion, service search on the services page, form progress + live validation, toast notifications, back-to-top and a mobile sticky CTA. Respects `prefers-reduced-motion`.

## Leads

The form opens an email draft to `hello@nbfcexpert.in` in the visitor’s mail app. A copy of each submitted brief — and an anonymous page-view note — is also saved in that visitor’s own browser (`localStorage`) so the on-device admin dashboard can show it. Nothing is uploaded to a server by this website until a backend endpoint is configured.

Change the address in:

- `js/main.js` (`leadEmail`)
- the visible `hello@nbfcexpert.in` links in the HTML pages
- `privacy.html`, if the way a brief is delivered changes

To submit without opening a mail app, set `formEndpoint` in `js/main.js` to a form service URL that accepts a JSON POST, then update the privacy note so it describes that service.

## Admin Dashboard

Open [`/admin/`](admin/index.html) (footer → **Admin Dashboard**). Demo passcode: `admin123` — change it in **Settings & Data** after login.

- **Overview** — enquiry/visitor KPIs, conversion, 7/14/30-day traffic-vs-enquiries chart, service donut, pipeline by status, top pages & referrers, latest enquiries.
- **Enquiries** — full pipeline queue: search, filter by status/service/source, sort, pagination, bulk select (set status, export, delete), detail drawer with Call / Email / WhatsApp actions, status + priority + internal notes, add-manually, export CSV/JSON, import JSON.
- **Visitors** — page views, unique sessions, pages/session, active sessions, traffic chart, device/browser split, top pages & sources, recent-visit log, clear-data control.
- **Services** — demand, new and converted counts per service line; click a card to filter the queue.
- **Settings & Data** — demo-data toggle, endpoint/email hints, passcode change, export/import/reset/wipe.

**How data flows today (static site, no backend):** enquiries submitted and pages viewed *in the same browser* appear as `LIVE`; clearly-labelled demo rows (`Demo`) let you explore the pipeline. This means the dashboard on your laptop does **not** yet see enquiries from other people’s devices.

**To go fully live:** create a form backend (Formspree, Web3Forms, Supabase, Firebase, or a Google Apps Script web app), set its POST URL as `formEndpoint` in `js/main.js` (and in dashboard Settings), then point the dashboard at that backend’s list API. Protect `/admin/` with real server-side auth (e.g. Cloudflare Access) before relying on it — the built-in passcode is a client-side gate only, and `robots.txt` already excludes `/admin/` from indexing.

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
