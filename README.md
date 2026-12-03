# NBFCEXPERT

Lead site for [nbfcexpert.in](https://nbfcexpert.in). It introduces the compliance desk and collects enquiries from NBFCs, fintechs, DSAs, and small finance companies.

Services covered: NBFC compliance, CERSAI, CKYC, credit bureau reporting, RBI compliance, digital-lending checklists, and DSA partner files.

## Leads

The form opens an email draft to `hello@nbfcexpert.in` in the visitor’s mail app. Nothing is stored on the website until that draft is sent.

Change the address in:

- `js/main.js` (`leadEmail`)
- the visible `hello@nbfcexpert.in` links in the HTML pages
- `privacy.html`, if the way a brief is delivered changes

To submit without opening a mail app, set `formEndpoint` in `js/main.js` to a form service URL that accepts a JSON POST, then update the privacy note so it describes that service.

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
