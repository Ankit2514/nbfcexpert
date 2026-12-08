# Auto mail for enquiries

## What is live on the website now

The enquiry forms POST to **FormSubmit** (`https://formsubmit.co/ajax/hello@nbfcexpert.in`):

1. **You** receive the full enquiry at `hello@nbfcexpert.in` (with Ticket No).
2. **The visitor** gets an automatic confirmation email with their Ticket No.

**First-time only:** the first real submission triggers a FormSubmit activation email to `hello@nbfcexpert.in` — open it and click **Activate Form**. After that, every enquiry auto-sends.

Your Gmail **App Password is not used by the public website** (and must never be). Putting it in `js/main.js` would expose it to anyone who views the page source on GitHub Pages.

## Optional upgrade — send as hello@nbfcexpert.in (Google Apps Script)

FormSubmit delivers *to* your inbox. To also send confirmation/admin-update mail *from* `hello@nbfcexpert.in` (and power Admin → Send Email Update), deploy `Code.gs`:

1. Sign in to Google as **hello@nbfcexpert.in**.
2. Open [script.google.com](https://script.google.com) → **New project**.
3. Paste all of `backend/Code.gs` → Save.
4. **Deploy** → **New deployment** → type **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Copy the Web App URL.
6. Put that URL in:
   - `js/main.js` → `CONFIG.formEndpoint`
   - Admin → Settings → Form endpoint URL  
7. Commit & push.

`MailApp` then sends as that Google account — **no app password needed** in Apps Script.

## If you use EmailJS / SMTP later

Store the Gmail App Password only inside the EmailJS (or similar) dashboard, never in this repo. See `secrets.local.example.json`.

## Security

Because the app password was shared in chat, regenerate it under  
Google Account → Security → App passwords  
after you finish setup, and update any SMTP dashboard that used the old one.
