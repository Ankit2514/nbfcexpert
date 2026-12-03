/**
 * NBFCEXPERT — Mail & Ticket Backend (Google Apps Script, free)
 * ------------------------------------------------------------
 * What it does:
 *  1. Receives enquiry POSTs from the website form (js/main.js formEndpoint)
 *     and from the Admin Dashboard (Settings → endpoint).
 *  2. Generates a Unique Ticket No if one was not supplied.
 *  3. Sends a CONFIRMATION EMAIL to the enquirer with the Ticket No.
 *  4. Sends a notification email to the admin.
 *  5. Handles action:"admin_update" — emails a status update to the customer
 *     directly from the Admin Panel.
 *  6. Handles action:"resend_confirmation" — resends the confirmation email.
 *  7. Logs every enquiry to a Google Sheet tab named "Enquiries".
 *
 * SETUP (5 minutes):
 *  1. Go to https://script.google.com → New project → paste this whole file.
 *  2. Change ADMIN_EMAIL below to your inbox.
 *  3. (Optional) Create a Google Sheet and paste its ID in SHEET_ID to log
 *     enquiries there. Leave "" to auto-create/use the bound spreadsheet
 *     or skip logging silently if none is available.
 *  4. Deploy → New deployment → Web app → Execute as: Me,
 *     Who has access: Anyone → Deploy → copy the Web App URL.
 *  5. Paste that URL in BOTH places:
 *       - js/main.js  → CONFIG.formEndpoint
 *       - Admin Dashboard → Settings & Data → Form endpoint URL
 *     Then commit/redeploy the site.
 *
 * NOTE: Emails are sent from the Google account that owns this script
 * (MailApp). Set up that account / an alias so customers see a
 * professional sender, and add SPF/DKIM on your domain if you later
 * move to a dedicated mail service.
 */

var ADMIN_EMAIL = "hello@nbfcexpert.in"; // <-- change to your inbox
var SHEET_ID = ""; // optional: Google Sheet ID for the enquiry log
var BRAND = "NBFCEXPERT";

function doPost(e) {
  try {
    var data = {};
    if (e && e.postData && e.postData.contents) data = JSON.parse(e.postData.contents);
    var action = data.action || "enquiry";

    if (action === "admin_update") return handleAdminUpdate_(data);
    if (action === "resend_confirmation") return handleResend_(data);
    return handleEnquiry_(data);
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doGet() {
  return json_({ ok: true, service: BRAND + " mail backend", time: new Date().toISOString() });
}

/* ---------------- enquiry + confirmation ---------------- */

function handleEnquiry_(d) {
  var ticket = d.ticket_id || makeTicket_();
  var row = [
    new Date(), ticket, d.name || "", d.email || "", d.phone || "",
    d.organisation || "", d.org_type || "", d.city || "", d.service || "",
    d.volume || "", "New", d.message || "", "Website"
  ];
  logToSheet_(row);

  // 1) Confirmation email to the enquirer (with Unique Ticket No)
  if (d.email) {
    MailApp.sendEmail({
      to: d.email,
      replyTo: ADMIN_EMAIL,
      subject: BRAND + " — Enquiry confirmed [" + ticket + "]",
      body:
        "Dear " + (d.name || "Customer") + ",\n\n" +
        "Thank you for contacting " + BRAND + ". Your enquiry has been received.\n\n" +
        "Ticket No: " + ticket + "\n" +
        "Service: " + (d.service || "") + "\n" +
        "Organisation: " + (d.organisation || "") + "\n" +
        "Status: New\n\n" +
        "Please quote this Ticket No in every email, call or WhatsApp message " +
        "about this enquiry. We will update you on this email as it progresses.\n\n" +
        "— Team " + BRAND + "\n" + ADMIN_EMAIL
    });
  }

  // 2) Notification to admin
  MailApp.sendEmail({
    to: ADMIN_EMAIL,
    replyTo: d.email || ADMIN_EMAIL,
    subject: "[" + ticket + "] New enquiry — " + (d.organisation || d.name || "Website"),
    body:
      "New enquiry received on nbfcexpert.in\n\n" +
      "Ticket No: " + ticket + "\n" +
      "Name: " + (d.name || "") + "\n" +
      "Email: " + (d.email || "") + "\n" +
      "Phone: " + (d.phone || "") + "\n" +
      "Organisation: " + (d.organisation || "") + " (" + (d.org_type || "") + ")\n" +
      "City: " + (d.city || "") + "\n" +
      "Service: " + (d.service || "") + "\n" +
      "Volume: " + (d.volume || "") + "\n\n" +
      "Message:\n" + (d.message || "") + "\n\n" +
      "Manage it in the Admin Dashboard → Enquiries → search " + ticket
  });

  return json_({ ok: true, ticket_id: ticket, confirmation_sent: !!d.email });
}

/* ---------------- admin → customer update ---------------- */

function handleAdminUpdate_(d) {
  var to = d.to || d.email;
  if (!to) return json_({ ok: false, error: "Missing customer email" });
  MailApp.sendEmail({
    to: to,
    replyTo: ADMIN_EMAIL,
    subject: d.subject || (BRAND + " Update [" + (d.ticket_id || "") + "]"),
    body: d.message || defaultUpdateBody_(d)
  });
  return json_({ ok: true, ticket_id: d.ticket_id || "", update_sent: true });
}

function handleResend_(d) {
  var to = d.to || d.email;
  if (!to) return json_({ ok: false, error: "Missing customer email" });
  MailApp.sendEmail({
    to: to,
    replyTo: ADMIN_EMAIL,
    subject: d.subject || (BRAND + " — Enquiry confirmed [" + (d.ticket_id || "") + "]"),
    body: d.message ||
      ("Dear " + (d.name || "Customer") + ",\n\n" +
        "Thank you for contacting " + BRAND + ". Your enquiry has been received.\n\n" +
        "Ticket No: " + (d.ticket_id || "") + "\n" +
        "Service: " + (d.service || "") + "\n" +
        "Organisation: " + (d.organisation || "") + "\n" +
        "Status: " + (d.status || "New") + "\n\n" +
        "Please quote this Ticket No in every follow-up.\n\n" +
        "— Team " + BRAND + "\n" + ADMIN_EMAIL)
  });
  return json_({ ok: true, ticket_id: d.ticket_id || "", confirmation_sent: true });
}

function defaultUpdateBody_(d) {
  return "Dear " + (d.name || "Customer") + ",\n\n" +
    "Here is an update on your enquiry.\n\n" +
    "Ticket No: " + (d.ticket_id || "") + "\n" +
    "Current status: " + (d.status || "") + "\n" +
    "Service: " + (d.service || "") + "\n\n" +
    "Reply to this email quoting your Ticket No if you need anything else.\n\n" +
    "— Team " + BRAND + "\n" + ADMIN_EMAIL;
}

/* ---------------- helpers ---------------- */

function makeTicket_() {
  var d = new Date();
  var p = function (n) { return String("0" + n).slice(-2); };
  var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", rand = "";
  for (var i = 0; i < 6; i++) rand += chars[Math.floor(Math.random() * chars.length)];
  return "NBFC-" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + rand;
}

function logToSheet_(row) {
  try {
    var ss = null;
    if (SHEET_ID) ss = SpreadsheetApp.openById(SHEET_ID);
    else { try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {} }
    if (!ss) return;
    var sheet = ss.getSheetByName("Enquiries") || ss.insertSheet("Enquiries");
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["Received", "Ticket No", "Name", "Email", "Phone", "Organisation", "Org Type", "City", "Service", "Volume", "Status", "Message", "Source"]);
    }
    sheet.appendRow(row);
  } catch (e) { /* logging is best-effort; email is the critical path */ }
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
