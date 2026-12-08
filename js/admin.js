/* NBFCEXPERT Admin Dashboard — client-side demo build.
   Data sources: localStorage (real form submissions + visits on this device)
   plus clearly-labelled demo data. Connect a backend in Settings for live data. */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var ENQ_KEY = "nbfc_enquiries_v1", VISIT_KEY = "nbfc_visits_v1",
      DEMO_ENQ = "nbfc_demo_enq_v1", DEMO_VIS = "nbfc_demo_vis_v1",
      SET_KEY = "nbfc_admin_settings_v1", AUTH = "nbfc_admin_auth";
  var SERVICES = ["RBI and NBFC compliance", "Credit bureau reporting", "CERSAI", "CKYC", "Loan documentation", "MIS and Excel", "Not sure yet — help me scope it"];
  var SHORT = { "RBI and NBFC compliance": "RBI Compliance", "Credit bureau reporting": "Credit Bureau", "CERSAI": "CERSAI", "CKYC": "CKYC", "Loan documentation": "Loan Docs", "MIS and Excel": "MIS & Excel", "Not sure yet — help me scope it": "Not sure yet" };
  var COLORS = ["#0b4fd8", "#0ea5a4", "#7c5cff", "#f59e0b", "#ef4444", "#22c55e", "#94a3b8"];
  var ICONS = { "RBI and NBFC compliance": "🏛️", "Credit bureau reporting": "📊", "CERSAI": "🏠", "CKYC": "🪪", "Loan documentation": "📄", "MIS and Excel": "📈", "Not sure yet — help me scope it": "🧭" };
  var STATUSES = ["New", "Contacted", "In Progress", "Qualified", "Converted", "Closed"];
  var PAGE_SIZE = 8;

  function read(k, fb) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function makeTicket(ts) {
    var d = new Date(ts || Date.now()), p = function (n) { return String(n).padStart(2, "0"); };
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", rand = "";
    for (var i = 0; i < 6; i++) rand += chars[Math.floor(Math.random() * chars.length)];
    return "NBFC-" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + rand;
  }
  function ensureTickets(key) {
    var list = read(key, []), changed = false;
    if (!Array.isArray(list)) return;
    list.forEach(function (e) { if (e && !e.ticketId) { e.ticketId = makeTicket(e.createdAt); changed = true; } });
    if (changed) write(key, list);
  }
  /* ----- customer email builders ----- */
  function confirmationBody(e) {
    return ["Dear " + (e.name || "Customer") + ",", "", "Thank you for contacting NBFCEXPERT. Your enquiry has been received.", "", "Ticket No: " + e.ticketId, "Service: " + (e.service || ""), "Organisation: " + (e.organisation || ""), "Status: " + (e.status || "New"), "", "Please quote this Ticket No in every email, call or WhatsApp message about this enquiry. We will update you on this email as your enquiry progresses.", "", "— Team NBFCEXPERT", settings.email || "hello@nbfcexpert.in"].join("\n");
  }
  function updateBody(e, msg) {
    return ["Dear " + (e.name || "Customer") + ",", "", msg || "", "", "Ticket No: " + e.ticketId, "Current status: " + (e.status || "New"), "Service: " + (e.service || ""), "", "Reply to this email quoting your Ticket No if you need anything else.", "", "— Team NBFCEXPERT", settings.email || "hello@nbfcexpert.in"].join("\n");
  }
  function updateTemplate(e, type) {
    var svc = SHORT[e.service] || e.service || "your enquiry";
    var map = {
      received: "We have received your enquiry for " + svc + " and it is now in our queue. We will review it and get back to you on a business day.",
      progress: "Good news — work on your " + svc + " enquiry is now in progress. We will share the next update as soon as this stage is complete.",
      docs: "To move your " + svc + " enquiry forward, we need a few details from your side. Please reply to this email with the requested information — no customer KYC or account files yet, we will agree a secure channel if those are needed.",
      call: "We would like to schedule a short call to discuss your " + svc + " enquiry. Please reply with a time that suits you, or simply respond to this email and we will coordinate.",
      completed: "Your " + svc + " enquiry has been completed from our side. Thank you for choosing NBFCEXPERT — reply to this email quoting your ticket number if you need anything further.",
      custom: ""
    };
    return map[type] != null ? map[type] : map.received;
  }
  function sendViaBackend(payload) {
    if (!settings.endpoint) return Promise.resolve(false);
    var isAppsScript = /script\.google\.com|script\.googleusercontent\.com/.test(settings.endpoint);
    return fetch(settings.endpoint, { method: "POST", headers: { "Content-Type": isAppsScript ? "text/plain;charset=utf-8" : "application/json", Accept: "application/json" }, body: JSON.stringify(payload) })
      .then(function (r) { return r.ok; }).catch(function () { return false; });
  }
  function openMailTo(to, subject, body) {
    var a = document.createElement("a");
    a.href = "mailto:" + encodeURIComponent(to || "") + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    document.body.appendChild(a); a.click(); a.remove();
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function initials(n) { return String(n || "?").trim().split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join("").toUpperCase(); }
  function fmtDate(ts) { var d = new Date(ts); return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) + ", " + d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }); }
  function dayLabel(ts) { return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short" }); }
  function statusClass(s) { return "badge st-" + String(s || "New").toLowerCase().replace(/\s+/g, "-"); }
  function toast(msg) {
    var t = document.createElement("div"); t.className = "toast"; t.textContent = "✓  " + msg; document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add("show"); });
    setTimeout(function () { t.classList.remove("show"); setTimeout(function () { t.remove(); }, 380); }, 2600);
  }
  function seeded(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---------- settings ---------- */
  var DEFAULT_PASS = "Gupta@2514";
  var DEFAULT_ENDPOINT = "https://formsubmit.co/ajax/hello@nbfcexpert.in";
  var settings = Object.assign({ demo: true, endpoint: DEFAULT_ENDPOINT, email: "hello@nbfcexpert.in", passcode: DEFAULT_PASS, demoHidden: false }, read(SET_KEY, {}));
  if (!settings.passcode || settings.passcode === "admin123") { settings.passcode = DEFAULT_PASS; }
  if (!settings.endpoint) settings.endpoint = DEFAULT_ENDPOINT;
  function saveSettings() { write(SET_KEY, settings); }
  saveSettings();

  /* ---------- demo seed ---------- */
  function seedDemo() {
    if (localStorage.getItem(DEMO_ENQ)) return;
    var rnd = seeded(42), now = Date.now(), day = 864e5;
    var people = [
      ["Amit Sharma", "Northbridge Capital", "NBFC", "Mumbai"], ["Meera Iyer", "Kaveri Finserv", "NBFC", "Chennai"],
      ["Rohit Verma", "QuickLoans India", "Fintech / LSP", "Gurgaon"], ["Sana Khan", "UrbanNest Finance", "Housing or other lender", "Pune"],
      ["Vikram Reddy", "Deccan Small Finance", "Small finance company", "Hyderabad"], ["Priya Nair", "Malabar Micro", "NBFC", "Kochi"],
      ["Arjun Patel", "GrowthDSA Network", "DSA", "Ahmedabad"], ["Kavita Singh", "Apex Home Loans", "Housing or other lender", "Delhi"],
      ["Nikhil Bose", "FinEdge Partners", "Fintech / LSP", "Kolkata"], ["Divya Menon", "Sagarika Credits", "NBFC", "Bengaluru"],
      ["Farhan Ali", "CityKart Finance", "NBFC", "Jaipur"], ["Shreya Kulkarni", "Vidarbha Fin", "DSA", "Nagpur"],
      ["Manoj Gupta", "Himalaya Fincorp", "NBFC", "Lucknow"], ["Anita Desai", "Coastal Microfinance", "Small finance company", "Mangalore"],
      ["Rajesh Kumar", "Metro Vehicle Finance", "NBFC", "Indore"], ["Neha Joshi", "Pragati Loans", "Fintech / LSP", "Pune"]
    ];
    var msgs = {
      "CERSAI": "Security interest charges are piling up and satisfactions are behind. Need clean-up plus ongoing filing support.",
      "Credit bureau reporting": "Monthly bureau submission keeps getting rejects. Need validation before upload across all four bureaus.",
      "RBI and NBFC compliance": "DNBS returns and COSMOS filings are consuming our team. Looking for end-to-end compliance support.",
      "CKYC": "CKYC uploads are pending for a large customer base. Need bulk upload and reconciliation.",
      "Loan documentation": "Need standard loan + ICD agreement formats aligned to current regulations.",
      "MIS and Excel": "Portfolio MIS is fully manual today. Want automated dashboards and audit-ready data packs.",
      "Not sure yet — help me scope it": "We are a growing NBFC and need a compliance health-check before deciding scope."
    };
    var vols = ["Under 100", "100 to 1,000", "1,000 to 10,000", "10,000+"];
    var enqs = people.map(function (p, i) {
      var svc = SERVICES[Math.floor(rnd() * 6)];
      var ts = now - Math.floor(rnd() * 13) * day - Math.floor(rnd() * 20) * 36e5;
      return { id: "demo-" + i, ticketId: makeTicket(ts), createdAt: ts, name: p[0], email: p[0].split(" ")[0].toLowerCase() + "@" + p[1].toLowerCase().replace(/[^a-z]/g, "") + ".in", phone: "98" + String(700000000 + Math.floor(rnd() * 99999999)).slice(0, 8), organisation: p[1], orgType: p[2], city: p[3], service: svc, volume: vols[Math.floor(rnd() * vols.length)], message: msgs[svc], status: STATUSES[Math.min(5, Math.floor(rnd() * 4) + (i % 3 === 0 ? 1 : 0))], priority: ["High", "Medium", "Medium", "Low"][Math.floor(rnd() * 4)], note: "", source: "Demo", read: rnd() > 0.4 };
    });
    enqs.sort(function (a, b) { return b.createdAt - a.createdAt; });
    if (enqs[0]) { enqs[0].status = "New"; enqs[0].read = false; }
    if (enqs[1]) { enqs[1].status = "New"; enqs[1].read = false; }
    write(DEMO_ENQ, enqs);

    var pages = [["/", "Home"], ["/services.html", "Services"], ["/contact.html", "Contact"], ["/index.html#finder", "Service Finder"], ["/index.html#how", "How We Work"], ["/privacy.html", "Privacy"]];
    var refs = ["Direct", "Google Search", "LinkedIn", "WhatsApp share", "Direct", "Google Search"];
    var devs = ["Mobile", "Desktop", "Desktop", "Mobile", "Tablet"];
    var brs = ["Chrome", "Chrome", "Safari", "Edge", "Firefox"];
    var visits = [];
    for (var d = 13; d >= 0; d--) {
      var count = 9 + Math.floor(rnd() * 18) + (d < 3 ? 6 : 0);
      for (var j = 0; j < count; j++) {
        var pg = pages[Math.floor(rnd() * pages.length)];
        visits.push({ id: uid() + d + j, ts: now - d * day - Math.floor(rnd() * 22) * 36e5, page: pg[0], title: pg[1], referrer: refs[Math.floor(rnd() * refs.length)], device: devs[Math.floor(rnd() * devs.length)], browser: brs[Math.floor(rnd() * brs.length)], sessionId: "demo-s" + Math.floor(rnd() * 90), source: "Demo" });
      }
    }
    write(DEMO_VIS, visits);
  }

  /* ---------- state ---------- */
  var state = { view: "overview", page: 1, currentId: null, selected: {}, calCursor: new Date(), calSelected: new Date(), editCalId: null };
  state.calCursor.setDate(1);
  function realEnquiries() { return read(ENQ_KEY, []); }
  function demoEnquiries() { return read(DEMO_ENQ, []); }
  function allEnquiries() {
    var list = realEnquiries().slice();
    if (settings.demo) list = list.concat(demoEnquiries());
    return list.sort(function (a, b) { return b.createdAt - a.createdAt; });
  }
  function allVisits() {
    var list = read(VISIT_KEY, []).slice();
    if (settings.demo) list = list.concat(read(DEMO_VIS, []));
    return list.sort(function (a, b) { return b.ts - a.ts; });
  }
  function rangeMs() { var d = parseInt($("#rangeSelect").value, 10); return d === 0 ? Infinity : d * 864e5; }
  function inRange(ts) { return Date.now() - ts <= rangeMs(); }
  function saveEnquiry(item) {
    var key = item.source === "Demo" ? DEMO_ENQ : ENQ_KEY;
    var list = read(key, []), i = list.findIndex(function (x) { return x.id === item.id; });
    if (i >= 0) list[i] = item; else list.unshift(item);
    write(key, list);
  }
  function deleteEnquiry(item) {
    [ENQ_KEY, DEMO_ENQ].forEach(function (k) { write(k, read(k, []).filter(function (x) { return x.id !== item.id; })); });
  }
  function findEnquiry(id) { return allEnquiries().find(function (x) { return x.id === id; }); }

  /* ---------- auth ---------- */
  function isAuthed() { try { return sessionStorage.getItem(AUTH) === "1"; } catch (e) { return false; } }
  function showApp() { $("#loginScreen").hidden = true; $("#app").hidden = false; render(); }
  $("#loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    if ($("#passcode").value === settings.passcode) { try { sessionStorage.setItem(AUTH, "1"); } catch (err) {} $("#loginErr").hidden = true; showApp(); toast("Welcome back 👋"); }
    else { $("#loginErr").hidden = false; $("#passcode").select(); }
  });
  $("#logoutBtn").addEventListener("click", function () { try { sessionStorage.removeItem(AUTH); } catch (e) {} location.reload(); });

  /* ---------- navigation ---------- */
  var TITLES = { overview: ["Overview", "What's happening on nbfcexpert.in"], enquiries: ["Enquiries", "Every lead in one queue — search, filter, update"], visitors: ["Visitors", "Who is visiting, from where, on what"], services: ["Services", "Demand across your six service lines"], calendar: ["Compliance Calendar", "Add, edit and organise recurring NBFC tasks"], settings: ["Settings & Data", "Backend, security and your local data"] };
  function switchView(v) {
    state.view = v;
    $$(".side-nav button[data-view]").forEach(function (b) { b.classList.toggle("active", b.dataset.view === v); });
    $$("[data-view-panel]").forEach(function (p) { p.hidden = p.dataset.viewPanel !== v; });
    $("#viewTitle").textContent = TITLES[v][0]; $("#viewSub").textContent = TITLES[v][1];
    $("#sidebar").classList.remove("open");
    render();
  }
  $$(".side-nav button[data-view]").forEach(function (b) { b.addEventListener("click", function () { switchView(b.dataset.view); }); });
  $$("[data-goto]").forEach(function (b) { b.addEventListener("click", function () { switchView(b.dataset.goto); }); });
  $("#menuBtn").addEventListener("click", function () { $("#sidebar").classList.toggle("open"); });
  $("[data-theme-toggle]").addEventListener("click", function () {
    var cur = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", cur); try { localStorage.setItem("nbfc-theme", cur); } catch (e) {}
  });
  $("#rangeSelect").addEventListener("change", render);
  $("#globalSearch").addEventListener("input", function (e) { $("#enqSearch").value = e.target.value; state.page = 1; if (state.view !== "enquiries") switchView("enquiries"); else renderEnquiries(); });
  $("#dismissDemo").addEventListener("click", function () { settings.demoHidden = true; saveSettings(); render(); });
  $("#exportBtn").addEventListener("click", function () { download("nbfcexpert-enquiries.csv", toCSV(filteredEnquiries()), "text/csv"); });

  /* ---------- charts ---------- */
  function setupCanvas(cv) {
    var dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect();
    cv.width = Math.max(300, r.width) * dpr; cv.height = (parseInt(getComputedStyle(cv).height) || 260) * dpr;
    var ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: Math.max(300, r.width), h: parseInt(getComputedStyle(cv).height) || 260 };
  }
  function daysSeries(days) {
    var out = [], now = new Date(); now.setHours(23, 59, 59, 999);
    for (var i = days - 1; i >= 0; i--) { var end = now.getTime() - i * 864e5, start = end - 864e5 + 1; out.push({ label: dayLabel(end), start: start, end: end, visits: 0, enqs: 0 }); }
    allVisits().forEach(function (v) { var b = out.find(function (x) { return v.ts >= x.start && v.ts <= x.end; }); if (b) b.visits++; });
    allEnquiries().forEach(function (e) { var b = out.find(function (x) { return e.createdAt >= x.start && e.createdAt <= x.end; }); if (b) b.enqs++; });
    return out;
  }
  function drawTrend(cv, data) {
    if (!cv || !cv.offsetParent) return; var s = setupCanvas(cv), ctx = s.ctx, W = s.w, H = s.h;
    var pad = { l: 34, r: 10, t: 14, b: 26 }, max = Math.max(6, Math.max.apply(null, data.map(function (d) { return d.visits; })));
    ctx.clearRect(0, 0, W, H); ctx.font = "11px Inter"; ctx.fillStyle = "#8a97a8"; ctx.strokeStyle = "rgba(140,155,175,.25)";
    for (var g = 0; g <= 4; g++) { var y = pad.t + (H - pad.t - pad.b) * g / 4; ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke(); ctx.fillText(String(Math.round(max * (1 - g / 4))), 6, y + 4); }
    var step = (W - pad.l - pad.r) / Math.max(1, data.length - 1);
    function pts(key) { return data.map(function (d, i) { return [pad.l + i * step, pad.t + (H - pad.t - pad.b) * (1 - d[key] / max)]; }); }
    function line(p, color, fill) {
      ctx.beginPath(); p.forEach(function (pt, i) { i ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1]); });
      if (fill) { ctx.save(); ctx.lineTo(p[p.length - 1][0], H - pad.b); ctx.lineTo(p[0][0], H - pad.b); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.restore(); ctx.beginPath(); p.forEach(function (pt, i) { i ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1]); }); }
      ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.lineJoin = "round"; ctx.stroke();
      ctx.fillStyle = color; p.forEach(function (pt) { ctx.beginPath(); ctx.arc(pt[0], pt[1], 3, 0, 7); ctx.fill(); });
    }
    line(pts("visits"), "#0b4fd8", "rgba(11,79,216,.10)");
    var emax = Math.max(3, Math.max.apply(null, data.map(function (d) { return d.enqs; })));
    var ep = data.map(function (d, i) { return [pad.l + i * step, pad.t + (H - pad.t - pad.b) * (1 - d.enqs / emax * 0.55)]; });
    line(ep, "#0ea5a4");
    ctx.fillStyle = "#8a97a8";
    data.forEach(function (d, i) { if (i % Math.ceil(data.length / 7) === 0 || i === data.length - 1) ctx.fillText(d.label, pad.l + i * step - 14, H - 8); });
  }
  function drawDonut(cv, counts) {
    if (!cv || !cv.offsetParent) return; var s = setupCanvas(cv), ctx = s.ctx;
    var total = counts.reduce(function (a, c) { return a + c.value; }, 0) || 1;
    var cx = s.w / 2, cy = 110, r = 78, a0 = -Math.PI / 2;
    ctx.clearRect(0, 0, s.w, s.h);
    counts.forEach(function (c, i) { var a1 = a0 + (c.value / total) * Math.PI * 2; ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.arc(cx, cy, r * 0.58, a1, a0, true); ctx.closePath(); ctx.fillStyle = COLORS[i % COLORS.length]; ctx.fill(); a0 = a1; });
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--ink") || "#0b1220"; ctx.font = "800 24px 'Plus Jakarta Sans'"; ctx.textAlign = "center"; ctx.fillText(String(counts.reduce(function (a, c) { return a + c.value; }, 0)), cx, cy + 2);
    ctx.font = "11px Inter"; ctx.fillStyle = "#8a97a8"; ctx.fillText("enquiries", cx, cy + 20); ctx.textAlign = "left";
  }
  function bars(el, pairs, colorFn) {
    var max = Math.max(1, Math.max.apply(null, pairs.map(function (p) { return p[1]; })));
    el.innerHTML = pairs.length ? pairs.map(function (p, i) { return '<div class="bar-row"><span>' + esc(p[0]) + '</span><div class="bar-track"><div class="bar-fill" style="width:' + Math.round(p[1] / max * 100) + '%;background:' + (colorFn ? colorFn(i) : "linear-gradient(90deg,#0b4fd8,#0ea5a4)") + '"></div></div><b>' + p[1] + "</b></div>"; }).join("") : '<p style="color:var(--muted)">No data yet in this range.</p>';
  }
  function countBy(list, keyFn) { var m = {}; list.forEach(function (x) { var k = keyFn(x) || "—"; m[k] = (m[k] || 0) + 1; }); return Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (a, b) { return b[1] - a[1]; }); }

  /* ---------- overview ---------- */
  function renderOverview() {
    var enqs = allEnquiries().filter(function (e) { return inRange(e.createdAt); });
    var vis = allVisits().filter(function (v) { return inRange(v.ts); });
    var sessions = {}; vis.forEach(function (v) { sessions[v.sessionId || v.id] = 1; });
    var newCount = allEnquiries().filter(function (e) { return e.status === "New"; }).length;
    $("#kpiEnq").textContent = enqs.length;
    $("#kpiEnqSub").textContent = enqs.filter(function (e) { return e.source === "Live"; }).length + " live · " + enqs.filter(function (e) { return e.source === "Demo"; }).length + " demo in range";
    $("#kpiVis").textContent = vis.length;
    $("#kpiVisSub").textContent = Object.keys(sessions).length + " unique sessions";
    $("#kpiConv").textContent = (Object.keys(sessions).length ? (enqs.length / Object.keys(sessions).length * 100) : 0).toFixed(1) + "%";
    $("#kpiNew").textContent = newCount;
    var nb = $("#newCount"); nb.hidden = !newCount; nb.textContent = newCount;
    var days = Math.min(30, Math.max(7, parseInt($("#rangeSelect").value, 10) || 14));
    drawTrend($("#trendChart"), daysSeries(days));
    var bySvc = SERVICES.map(function (s) { return { label: s, value: enqs.filter(function (e) { return e.service === s; }).length }; }).filter(function (x) { return x.value > 0; });
    drawDonut($("#donutChart"), bySvc);
    $("#donutLegend").innerHTML = bySvc.map(function (c, i) { return '<span><i style="background:' + COLORS[i % COLORS.length] + '"></i>' + esc(SHORT[c.label]) + " · " + c.value + "</span>"; }).join("") || '<span style="color:var(--muted)">No enquiries in range</span>';
    var total = Math.max(1, allEnquiries().length);
    $("#statusBars").innerHTML = STATUSES.map(function (st) { var n = allEnquiries().filter(function (e) { return e.status === st; }).length; return '<div class="status-row"><span>' + st + '</span><div class="bar-track"><div class="bar-fill" style="width:' + Math.round(n / total * 100) + '%"></div></div><b>' + n + "</b></div>"; }).join("");
    bars($("#topPages"), countBy(vis).slice(0, 5).map(function (p) { return [p[0].replace(/^\//, "") || "Home", p[1]]; }, function (x) { return x.title || x.page; }));
    bars($("#topRefs"), countBy(vis, function (x) { return x.referrer; }).slice(0, 4));
    $("#recentList").innerHTML = allEnquiries().slice(0, 5).map(rowHTML).join("") || '<p style="color:var(--muted);padding:14px 2px">No enquiries yet. New website enquiries will appear here.</p>';
    $$("#recentList [data-open]").forEach(bindOpen);
  }
  function rowHTML(e) {
    return '<div class="enq-row" data-open="' + e.id + '"><span class="avatar">' + initials(e.name) + '</span><div style="flex:1;min-width:0"><b>' + esc(e.name) + (e.read ? "" : ' <span style="color:var(--brand)">●</span>') + '</b><small>' + esc(e.organisation || "") + " · " + esc(SHORT[e.service] || e.service) + (e.ticketId ? " · " + esc(e.ticketId) : "") + '</small></div><span class="' + statusClass(e.status) + '">' + esc(e.status) + '</span><span class="src' + (e.source === "Live" ? " live" : "") + '">' + esc(e.source || "Live") + '</span><small style="color:var(--muted)">' + fmtDate(e.createdAt) + "</small></div>";
  }
  function bindOpen(el) { el.addEventListener("click", function () { openDrawer(el.dataset.open); }); }

  /* ---------- enquiries ---------- */
  function filteredEnquiries() {
    var q = ($("#enqSearch").value || "").toLowerCase(), st = $("#filterStatus").value, sv = $("#filterService").value, src = $("#filterSource").value;
    var list = allEnquiries().filter(function (e) {
      if (st && e.status !== st) return false; if (sv && e.service !== sv) return false; if (src && (e.source || "Live") !== src) return false;
      if (q && ![e.name, e.email, e.phone, e.organisation, e.city, e.service, e.message, e.ticketId].join(" ").toLowerCase().includes(q)) return false;
      return true;
    });
    var s = $("#sortBy").value, pr = { High: 0, Medium: 1, Low: 2 };
    if (s === "old") list.sort(function (a, b) { return a.createdAt - b.createdAt; });
    if (s === "name") list.sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
    if (s === "priority") list.sort(function (a, b) { return (pr[a.priority] - pr[b.priority]) || (b.createdAt - a.createdAt); });
    return list;
  }
  function renderEnquiries() {
    var list = filteredEnquiries();
    var pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (state.page > pages) state.page = pages;
    var slice = list.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);
    $("#enqBody").innerHTML = slice.map(function (e) {
      return "<tr data-open=\"" + e.id + "\" class=\"" + (e.read ? "" : "unread") + "\"><td><input type=\"checkbox\" data-check=\"" + e.id + "\" " + (state.selected[e.id] ? "checked" : "") + "></td>" +
        '<td><div class="person"><span class="avatar">' + initials(e.name) + "</span><div><b>" + esc(e.name) + '</b><small>' + esc(e.email || e.phone || "") + "</small></div></div></td>" +
        '<td><span class="ticket">' + esc(e.ticketId || "—") + "</span></td>" +
        "<td>" + esc(SHORT[e.service] || e.service) + '</td><td>' + esc(e.organisation || "—") + "<small style=\"display:block;color:var(--muted)\">" + esc(e.orgType || "") + "</small></td>" +
        "<td>" + fmtDate(e.createdAt) + '</td><td><span class="prio ' + String(e.priority || "Medium").toLowerCase() + '">' + esc(e.priority || "Medium") + "</span></td>" +
        '<td><span class="' + statusClass(e.status) + '">' + esc(e.status) + '</span> <span class="src' + (e.source === "Live" ? " live" : "") + '">' + esc(e.source || "Live") + "</span></td>" +
        '<td><button class="btn btn-ghost btn-sm" data-open="' + e.id + '">View</button></td></tr>';
    }).join("");
    $("#enqEmpty").hidden = list.length > 0;
    $("#pageInfo").textContent = "Page " + state.page + " of " + pages + " · " + list.length + " enquiries";
    $("#prevPage").disabled = state.page <= 1; $("#nextPage").disabled = state.page >= pages;
    $$("#enqBody [data-open]").forEach(function (el) { el.addEventListener("click", function (ev) { if (ev.target.matches("input,button")) { if (ev.target.matches("button")) openDrawer(el.dataset.open); return; } openDrawer(el.dataset.open); }); });
    $$("#enqBody [data-check]").forEach(function (c) { c.addEventListener("change", function () { state.selected[c.dataset.check] = c.checked; updateBulk(); }); });
    updateBulk();
  }
  ["enqSearch", "filterStatus", "filterService", "filterSource", "sortBy"].forEach(function (id) { $("#" + id).addEventListener("input", function () { state.page = 1; renderEnquiries(); }); $("#" + id).addEventListener("change", function () { state.page = 1; renderEnquiries(); }); });
  $("#prevPage").addEventListener("click", function () { if (state.page > 1) { state.page--; renderEnquiries(); } });
  $("#nextPage").addEventListener("click", function () { state.page++; renderEnquiries(); });
  $("#checkAll").addEventListener("change", function (e) { $$("#enqBody [data-check]").forEach(function (c) { c.checked = e.target.checked; state.selected[c.dataset.check] = c.checked; }); updateBulk(); });
  function selectedIds() { return Object.keys(state.selected).filter(function (k) { return state.selected[k]; }); }
  function updateBulk() { var n = selectedIds().length; $("#bulkBar").classList.toggle("show", n > 0); $("#bulkCount").textContent = n + " selected"; }
  $("#bulkClear").addEventListener("click", function () { state.selected = {}; renderEnquiries(); });
  $("#bulkApply").addEventListener("click", function () {
    var st = $("#bulkStatus").value; if (!st) return toast("Choose a status first");
    selectedIds().forEach(function (id) { var e = findEnquiry(id); if (e) { e.status = st; e.read = true; saveEnquiry(e); } });
    state.selected = {}; toast("Status updated ✓"); render();
  });
  $("#bulkDelete").addEventListener("click", function () {
    if (!confirm("Delete " + selectedIds().length + " selected enquiries? This cannot be undone.")) return;
    selectedIds().forEach(function (id) { var e = findEnquiry(id); if (e) deleteEnquiry(e); });
    state.selected = {}; toast("Deleted ✓"); render();
  });
  $("#bulkExport").addEventListener("click", function () { download("selected-enquiries.csv", toCSV(selectedIds().map(findEnquiry).filter(Boolean)), "text/csv"); });

  /* ---------- drawer ---------- */
  function openDrawer(id) {
    var e = findEnquiry(id); if (!e) return; state.currentId = id;
    if (!e.read) { e.read = true; saveEnquiry(e); }
    $("#dAvatar").textContent = initials(e.name); $("#dName").textContent = e.name || "—";
    $("#dMeta").textContent = (e.organisation || "") + (e.city ? " · " + e.city : "") + " · " + fmtDate(e.createdAt);
    var b = $("#dStatusBadge"); b.textContent = e.status; b.className = statusClass(e.status);
    var src = $("#dSource"); src.textContent = e.source || "Live"; src.className = "src" + (e.source === "Live" ? " live" : "");
    var pr = $("#dPrio"); pr.textContent = (e.priority || "Medium") + " priority"; pr.className = "prio " + String(e.priority || "Medium").toLowerCase();
    $("#dTicket").textContent = "🎟️ " + (e.ticketId || "No ticket");
    $("#dCall").href = e.phone ? "tel:" + e.phone.replace(/\s/g, "") : "#";
    $("#dMail").href = e.email ? "mailto:" + e.email + "?subject=" + encodeURIComponent("NBFCEXPERT Update [" + (e.ticketId || "") + "] — " + (SHORT[e.service] || e.service)) + "&body=" + encodeURIComponent(updateBody(e, updateTemplate(e, "received"))) : "#";
    var digits = String(e.phone || "").replace(/\D/g, ""); if (digits.length === 10) digits = "91" + digits;
    $("#dWa").href = digits ? "https://wa.me/" + digits + "?text=" + encodeURIComponent("Hello " + (e.name || "") + ", this is NBFCEXPERT regarding your enquiry [" + (e.ticketId || "") + "] about " + (SHORT[e.service] || e.service) + ". Current status: " + (e.status || "New") + ".") : "#";
    var rows = [["Ticket No", e.ticketId], ["Email", e.email], ["Phone", e.phone], ["Organisation", e.organisation], ["Org type", e.orgType], ["City", e.city], ["Service", e.service], ["Volume / scale", e.volume], ["Received", fmtDate(e.createdAt)]];
    $("#dUpdateType").value = e.status === "Converted" || e.status === "Closed" ? "completed" : (e.status === "New" ? "received" : "progress");
    $("#dUpdateMsg").value = updateTemplate(e, $("#dUpdateType").value);
    $("#dGrid").innerHTML = rows.filter(function (r) { return r[1]; }).map(function (r) { return '<div class="detail-item"><span>' + r[0] + "</span><b>" + esc(r[1]) + "</b></div>"; }).join("");
    $("#dMsg").textContent = e.message || "No message provided.";
    $("#dStatus").value = e.status || "New"; $("#dPriority").value = e.priority || "Medium"; $("#dNote").value = e.note || "";
    $("#drawer").classList.add("open"); $("#overlay").classList.add("show"); render();
  }
  function closeDrawer() { $("#drawer").classList.remove("open"); $("#overlay").classList.remove("show"); }
  $("#closeDrawer").addEventListener("click", closeDrawer); $("#overlay").addEventListener("click", closeDrawer);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeDrawer(); $("#modalWrap").hidden = true; var cm = $("#calModalWrap"); if (cm) cm.hidden = true; } });
  $("#dSave").addEventListener("click", function () {
    var e = findEnquiry(state.currentId); if (!e) return;
    e.status = $("#dStatus").value; e.priority = $("#dPriority").value; e.note = $("#dNote").value; saveEnquiry(e);
    toast("Enquiry updated ✓"); closeDrawer(); render();
  });
  $("#dDelete").addEventListener("click", function () {
    var e = findEnquiry(state.currentId); if (!e) return;
    if (!confirm("Delete enquiry from " + e.name + "?")) return;
    deleteEnquiry(e); toast("Enquiry deleted"); closeDrawer(); render();
  });
  $("#dCopy").addEventListener("click", function () {
    var e = findEnquiry(state.currentId); if (!e) return;
    var txt = ["NBFCEXPERT ENQUIRY", "Ticket No: " + (e.ticketId || ""), "Name: " + e.name, "Email: " + (e.email || ""), "Phone: " + (e.phone || ""), "Organisation: " + (e.organisation || ""), "Service: " + e.service, "Status: " + e.status, "Message: " + (e.message || "")].join("\n");
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast("Brief copied ✓"); });
  });

  /* ----- send update / confirmation to customer ----- */
  $("#dUpdateType").addEventListener("change", function () {
    var e = findEnquiry(state.currentId); if (!e) return;
    $("#dUpdateMsg").value = updateTemplate(e, $("#dUpdateType").value);
  });
  function logUpdate(e, channel) {
    var stamp = new Date().toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    e.note = ((e.note || "") + (e.note ? "\n" : "") + "[" + stamp + " · " + channel + "] Update sent (" + $("#dUpdateType").value + ") — status: " + e.status).trim();
    saveEnquiry(e);
  }
  $("#dMailUpdate").addEventListener("click", function () {
    var e = findEnquiry(state.currentId); if (!e) return;
    if (!e.email) return toast("No email address on this enquiry");
    e.status = $("#dStatus").value; saveEnquiry(e);
    openMailTo(e.email, "NBFCEXPERT Update [" + e.ticketId + "] — " + (SHORT[e.service] || e.service), updateBody(e, $("#dUpdateMsg").value));
    logUpdate(e, "Email app"); toast("Email draft opened — press Send in your mail app"); render();
  });
  $("#dSendUpdate").addEventListener("click", function () {
    var e = findEnquiry(state.currentId); if (!e) return;
    if (!e.email) return toast("No email address on this enquiry");
    e.status = $("#dStatus").value; e.priority = $("#dPriority").value; saveEnquiry(e);
    var subject = "NBFCEXPERT Update [" + e.ticketId + "] — " + (SHORT[e.service] || e.service);
    var body = updateBody(e, $("#dUpdateMsg").value);
    if (!settings.endpoint) {
      openMailTo(e.email, subject, body); logUpdate(e, "Email app (no backend)");
      toast("No backend connected — opened your email app instead. Connect Code.gs in Settings for one-click sending."); render(); return;
    }
    toast("Sending email update…");
    sendViaBackend({ action: "admin_update", ticket_id: e.ticketId, to: e.email, email: e.email, name: e.name, service: e.service, status: e.status, subject: subject, message: body })
      .then(function (ok) {
        if (ok) { logUpdate(e, "Backend email"); toast("Email update sent to " + e.email + " ✓ [" + e.ticketId + "]"); }
        else { openMailTo(e.email, subject, body); toast("Backend did not respond — opened your email app instead"); }
        render();
      });
  });
  $("#dResendConf").addEventListener("click", function () {
    var e = findEnquiry(state.currentId); if (!e) return;
    if (!e.email) return toast("No email address on this enquiry");
    var subject = "NBFCEXPERT — Enquiry confirmed [" + e.ticketId + "]";
    if (!settings.endpoint) { openMailTo(e.email, subject, confirmationBody(e)); toast("Confirmation draft opened — press Send"); return; }
    toast("Resending confirmation…");
    sendViaBackend({ action: "resend_confirmation", ticket_id: e.ticketId, to: e.email, email: e.email, name: e.name, service: e.service, organisation: e.organisation, status: e.status, subject: subject, message: confirmationBody(e) })
      .then(function (ok) { toast(ok ? "Confirmation resent to " + e.email + " ✓" : "Backend did not respond — try Open in Email App"); });
  });

  /* ---------- new enquiry ---------- */
  $("#newBtn").addEventListener("click", function () { $("#modalWrap").hidden = false; });
  $("#closeModal").addEventListener("click", function () { $("#modalWrap").hidden = true; });
  $("#cancelModal").addEventListener("click", function () { $("#modalWrap").hidden = true; });
  $("#newForm").addEventListener("submit", function (ev) {
    ev.preventDefault(); var f = new FormData(ev.target);
    var item = { id: uid(), ticketId: makeTicket(), createdAt: Date.now(), name: f.get("name"), email: f.get("email"), phone: f.get("phone"), organisation: f.get("organisation"), orgType: f.get("org_type"), city: f.get("city"), service: f.get("service"), volume: "", message: f.get("message"), status: "New", priority: f.get("priority") || "Medium", note: "", source: "Manual", read: false };
    saveEnquiry(item); ev.target.reset(); $("#modalWrap").hidden = true; toast("Enquiry added ✓ Ticket " + item.ticketId); switchView("enquiries");
  });

  /* ---------- visitors ---------- */
  function renderVisitors() {
    var vis = allVisits().filter(function (v) { return inRange(v.ts); });
    var sessions = {}; vis.forEach(function (v) { sessions[v.sessionId || v.id] = 1; });
    var n = Object.keys(sessions).length;
    $("#vViews").textContent = vis.length; $("#vSessions").textContent = n;
    $("#vPps").textContent = n ? (vis.length / n).toFixed(1) : "0";
    var hourAgo = Date.now() - 36e5, recent = {};
    vis.forEach(function (v) { if (v.ts >= hourAgo) recent[v.sessionId || v.id] = 1; });
    $("#vActive").textContent = Object.keys(recent).length;
    drawTrend($("#visitorChart"), daysSeries(Math.min(30, Math.max(7, parseInt($("#rangeSelect").value, 10) || 14))));
    bars($("#deviceBars"), countBy(vis, function (x) { return x.device; }));
    bars($("#browserBars"), countBy(vis, function (x) { return x.browser; }));
    bars($("#visTopPages"), countBy(vis, function (x) { return x.title || x.page; }).slice(0, 6));
    bars($("#visTopRefs"), countBy(vis, function (x) { return x.referrer; }).slice(0, 6));
    $("#visitBody").innerHTML = vis.slice(0, 15).map(function (v) {
      return "<tr><td>" + fmtDate(v.ts) + "</td><td><b>" + esc(v.title || v.page) + '</b><small style="display:block;color:var(--muted)">' + esc(v.page) + "</small></td><td>" + esc(v.referrer || "Direct") + "</td><td>" + esc(v.device || "—") + "</td><td>" + esc(v.browser || "—") + '</td><td><span class="src' + (v.source === "Live" ? " live" : "") + '">' + esc(v.source || "Live") + "</span></td></tr>";
    }).join("") || '<tr><td colspan="6" style="color:var(--muted)">No visits recorded yet in this range. Visits from this browser are tracked automatically on the public site.</td></tr>';
  }
  $("#clearVisits").addEventListener("click", function () {
    if (!confirm("Clear ALL visitor data stored on this device (live + demo)?")) return;
    localStorage.removeItem(VISIT_KEY); localStorage.removeItem(DEMO_VIS); toast("Visitor data cleared"); render();
  });

  /* ---------- services ---------- */
  function renderServices() {
    var all = allEnquiries();
    $("#svcCards").innerHTML = SERVICES.map(function (s, i) {
      var list = all.filter(function (e) { return e.service === s; });
      var conv = list.filter(function (e) { return e.status === "Converted"; }).length;
      return '<button class="svc-card" data-svc="' + esc(s) + '"><span class="ic">' + (ICONS[s] || "🧩") + "</span><h3>" + esc(SHORT[s]) + "</h3><p>" + esc(s) + '</p><div class="nums"><span><b>' + list.length + "</b>enquiries</span><span><b>" + list.filter(function (e) { return e.status === "New"; }).length + "</b>new</span><span><b>" + conv + "</b>converted</span></div></button>";
    }).join("");
    $$("#svcCards [data-svc]").forEach(function (c) { c.addEventListener("click", function () { $("#filterService").value = c.dataset.svc; state.page = 1; switchView("enquiries"); }); });
    bars($("#svcBars"), SERVICES.map(function (s) { return [SHORT[s], all.filter(function (e) { return e.service === s; }).length]; }).sort(function (a, b) { return b[1] - a[1]; }), function (i) { return COLORS[i % COLORS.length]; });
  }

  /* ---------- compliance calendar manager ---------- */
  var CAL = window.NBFC_CAL;
  function calAll() { return CAL ? CAL.load() : []; }
  function renderCalendar() {
    if (!CAL) return;
    var list = calAll();
    /* month preview */
    var y = state.calCursor.getFullYear(), m = state.calCursor.getMonth();
    $("#calPrevTitle").textContent = state.calCursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    var startOffset = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate(), today = new Date(), html = "";
    for (var i = 0; i < startOffset; i++) html += '<div class="acal-day empty"></div>';
    for (var d = 1; d <= days; d++) {
      var evs = CAL.eventsForDate(new Date(y, m, d), list);
      var isToday = today.getFullYear() === y && today.getMonth() === m && today.getDate() === d;
      var isSel = state.calSelected && state.calSelected.getFullYear() === y && state.calSelected.getMonth() === m && state.calSelected.getDate() === d;
      html += '<button type="button" class="acal-day' + (isToday ? " today" : "") + (isSel ? " selected" : "") + '" data-acal-day="' + d + '"><b>' + d + '</b><span class="acal-dots">' + evs.map(function (e) { return '<i style="background:' + CAL.COLORS[e.svc] + '"></i>'; }).join("") + "</span></button>";
    }
    $("#calPreview").innerHTML = html;
    $$("#calPreview [data-acal-day]").forEach(function (b) { b.addEventListener("click", function () { state.calSelected = new Date(y, m, parseInt(b.dataset.acalDay, 10)); renderCalendar(); }); });
    var sel = state.calSelected, sev = sel ? CAL.eventsForDate(sel, list) : [];
    $("#calDayDetail").innerHTML = "<b style='font-size:14px'>" + (sel ? sel.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }) : "") + "</b>" +
      (sev.length ? sev.map(function (e) { return '<div class="cal-event-row"><span class="dot" style="background:' + CAL.COLORS[e.svc] + '"></span><div style="flex:1"><b>' + esc(e.title) + '</b><small>' + esc(CAL.LABELS[e.svc] || e.svc) + " · " + esc(e.desc || "") + '</small></div><button class="btn btn-ghost btn-sm" data-cal-edit="' + e.id + '">Edit</button></div>'; }).join("") : '<p style="color:var(--muted);font-size:13.5px">No events this day. Click + Add Event to schedule one.</p>');
    /* management list */
    var q = ($("#calSearch").value || "").toLowerCase(), fs = $("#calFilterSvc").value, fr = $("#calFilterRecur").value;
    var filtered = list.filter(function (e) {
      if (fs && e.svc !== fs) return false; if (fr && e.recur !== fr) return false;
      if (q && !(e.title + " " + (e.desc || "")).toLowerCase().includes(q)) return false;
      return true;
    });
    $("#calCount").textContent = filtered.length + " of " + list.length + " events";
    var groups = [["monthly", "🗓️ Monthly"], ["quarterly", "📆 Quarterly"], ["annual", "📅 Annual"], ["date", "📌 One-off Dates"]];
    $("#calList").innerHTML = groups.map(function (g) {
      var rows = filtered.filter(function (e) { return e.recur === g[0]; });
      if (!rows.length) return "";
      rows.sort(function (a, b) { return ((a.month || 0) - (b.month || 0)) || ((a.day || 0) - (b.day || 0)) || String(a.date || "").localeCompare(String(b.date || "")); });
      return '<p class="cal-group">' + g[1] + "</p>" + rows.map(function (e) {
        return '<div class="cal-event-row"><span class="dot" style="background:' + CAL.COLORS[e.svc] + '"></span><div style="flex:1;min-width:0"><b>' + esc(e.title) + '</b><small>' + esc(CAL.LABELS[e.svc] || e.svc) + " · " + esc(CAL.recurLabel(e)) + (e.desc ? " — " + esc(e.desc) : "") + '</small></div><button class="btn btn-ghost btn-sm" data-cal-edit="' + e.id + '">✏️ Edit</button><button class="btn btn-danger btn-sm" data-cal-del="' + e.id + '">Delete</button></div>';
      }).join("");
    }).join("") || '<p style="color:var(--muted)">No events match. Add your first event above.</p>';
    $$("#calList [data-cal-edit], #calDayDetail [data-cal-edit]").forEach(function (b) { b.addEventListener("click", function () { openCalEditor(calAll().find(function (x) { return x.id === b.dataset.calEdit; })); }); });
    $$("#calList [data-cal-del]").forEach(function (b) { b.addEventListener("click", function () {
      var e = calAll().find(function (x) { return x.id === b.dataset.calDel; });
      if (!e || !confirm("Delete calendar event “" + e.title + "”?")) return;
      CAL.save(calAll().filter(function (x) { return x.id !== e.id; }));
      toast("Calendar event deleted ✓"); renderCalendar();
    }); });
  }
  ["calSearch", "calFilterSvc", "calFilterRecur"].forEach(function (id) { $("#" + id).addEventListener("input", renderCalendar); $("#" + id).addEventListener("change", renderCalendar); });
  $("#calPrevBtn").addEventListener("click", function () { state.calCursor.setMonth(state.calCursor.getMonth() - 1); renderCalendar(); });
  $("#calNextBtn").addEventListener("click", function () { state.calCursor.setMonth(state.calCursor.getMonth() + 1); renderCalendar(); });
  $("#resetCalBtn").addEventListener("click", function () { if (!confirm("Reset the calendar to the default NBFC schedule? Your custom events will be removed.")) return; CAL.reset(); toast("Calendar reset to defaults ✓"); renderCalendar(); });
  function calFieldToggle() {
    var r = $("#calRecur").value;
    $("#calDayField").hidden = r === "date";
    $("#calMonthField").hidden = r !== "annual";
    $("#calDateField").hidden = r !== "date";
  }
  $("#calRecur").addEventListener("change", calFieldToggle);
  function openCalEditor(e) {
    state.editCalId = e ? e.id : null;
    var f = $("#calForm");
    $("#calModalTitle").textContent = e ? "Edit calendar event" : "Add calendar event";
    $("#calSaveBtn").textContent = e ? "Save changes" : "Add event";
    f.elements.title.value = e ? e.title : "";
    f.elements.svc.value = e ? e.svc : "rbi";
    f.elements.recur.value = e ? e.recur : "monthly";
    f.elements.day.value = e && e.day ? e.day : (state.calSelected ? state.calSelected.getDate() : 15);
    f.elements.month.value = e && e.month ? e.month : ((state.calSelected ? state.calSelected.getMonth() : 0) + 1);
    f.elements.date.value = e && e.date ? e.date : (state.calSelected ? CAL.iso(state.calSelected) : "");
    f.elements.desc.value = e ? (e.desc || "") : "";
    calFieldToggle();
    $("#calModalWrap").hidden = false;
  }
  $("#addCalBtn").addEventListener("click", function () { openCalEditor(null); });
  $("#closeCalModal").addEventListener("click", function () { $("#calModalWrap").hidden = true; });
  $("#cancelCalModal").addEventListener("click", function () { $("#calModalWrap").hidden = true; });
  $("#calForm").addEventListener("submit", function (ev) {
    ev.preventDefault(); var f = new FormData(ev.target);
    var recur = f.get("recur"), day = Math.min(31, Math.max(1, parseInt(f.get("day"), 10) || 1));
    var item = { id: state.editCalId || uid(), title: String(f.get("title") || "").trim(), svc: f.get("svc"), recur: recur, desc: String(f.get("desc") || "").trim() };
    if (!item.title) return toast("Give the event a title");
    if (recur === "date") { item.date = f.get("date"); if (!item.date) return toast("Pick the specific date"); var dp = new Date(item.date + "T00:00:00"); item.day = dp.getDate(); item.month = dp.getMonth() + 1; }
    else if (recur === "annual") { item.day = day; item.month = parseInt(f.get("month"), 10) || 1; }
    else item.day = day;
    var list = calAll(), idx = list.findIndex(function (x) { return x.id === item.id; });
    if (idx >= 0) list[idx] = item; else list.push(item);
    CAL.save(list);
    $("#calModalWrap").hidden = true;
    toast((state.editCalId ? "Calendar event updated ✓ " : "Calendar event added ✓ ") + item.title);
    state.editCalId = null; renderCalendar();
  });

  /* ---------- settings & data ---------- */
  function toCSV(list) {
    var head = ["Date", "Ticket No", "Name", "Email", "Phone", "Organisation", "Org Type", "City", "Service", "Volume", "Status", "Priority", "Source", "Message", "Note"];
    function q(v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }
    return [head.join(",")].concat(list.map(function (e) { return [new Date(e.createdAt).toISOString(), e.ticketId, e.name, e.email, e.phone, e.organisation, e.orgType, e.city, e.service, e.volume, e.status, e.priority, e.source, e.message, e.note].map(q).join(","); })).join("\n");
  }
  function download(name, content, type) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([content], { type: type || "application/octet-stream" })); a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 800);
  }
  function renderSettings() {
    $("#setEndpoint").value = settings.endpoint || ""; $("#setEmail").value = settings.email || ""; $("#setDemo").checked = !!settings.demo;
    $("#demoBanner").hidden = !(settings.demo && !settings.demoHidden && state.view === "overview");
  }
  $("#saveSettings").addEventListener("click", function () {
    settings.endpoint = $("#setEndpoint").value.trim(); settings.email = $("#setEmail").value.trim(); settings.demo = $("#setDemo").checked;
    if (settings.demo) seedDemo();
    saveSettings(); toast("Settings saved ✓"); render();
  });
  $("#changePass").addEventListener("click", function () {
    var v = $("#setPasscode").value; if (v.length < 6) return toast("Passcode must be at least 6 characters");
    settings.passcode = v; saveSettings(); $("#setPasscode").value = ""; toast("Passcode updated ✓ Use it on next login.");
  });
  $("#exportAll").addEventListener("click", function () { download("nbfcexpert-backup.json", JSON.stringify({ exportedAt: new Date().toISOString(), enquiries: allEnquiries(), visits: allVisits() }, null, 2), "application/json"); });
  $("#exportCsv").addEventListener("click", function () { download("nbfcexpert-enquiries.csv", toCSV(allEnquiries()), "text/csv"); });
  $("#resetDemo").addEventListener("click", function () { localStorage.removeItem(DEMO_ENQ); localStorage.removeItem(DEMO_VIS); seedDemo(); toast("Demo data reset ✓"); render(); });
  $("#wipeAll").addEventListener("click", function () {
    if (!confirm("Delete ALL local enquiries and visitor data on this device? Export first if needed.")) return;
    [ENQ_KEY, VISIT_KEY, DEMO_ENQ, DEMO_VIS].forEach(function (k) { localStorage.removeItem(k); });
    toast("All local data deleted"); render();
  });
  $("#importFile").addEventListener("change", function (e) {
    var file = e.target.files[0]; if (!file) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var data = JSON.parse(r.result), list = Array.isArray(data) ? data : data.enquiries;
        if (!Array.isArray(list)) throw new Error("bad");
        var existing = realEnquiries(), ids = {}; existing.forEach(function (x) { ids[x.id] = 1; });
        var added = 0;
        list.forEach(function (x) { if (x && x.name && !ids[x.id]) { x.source = x.source || "Manual"; x.status = x.status || "New"; if (!x.ticketId) x.ticketId = makeTicket(x.createdAt); existing.push(x); added++; } });
        write(ENQ_KEY, existing); toast("Imported " + added + " enquiries ✓"); render();
      } catch (err) { toast("Import failed — invalid JSON file"); }
    };
    r.readAsText(file); e.target.value = "";
  });

  /* ---------- master render ---------- */
  function render() {
    renderSettings();
    if (state.view === "overview") renderOverview();
    if (state.view === "enquiries") renderEnquiries();
    if (state.view === "visitors") renderVisitors();
    if (state.view === "services") renderServices();
    if (state.view === "calendar") renderCalendar();
    var newCount = allEnquiries().filter(function (e) { return e.status === "New"; }).length;
    var nb = $("#newCount"); if (nb) { nb.hidden = !newCount; nb.textContent = newCount; }
  }
  window.addEventListener("resize", function () { if (state.view === "overview" || state.view === "visitors") render(); });

  seedDemo();
  ensureTickets(ENQ_KEY); ensureTickets(DEMO_ENQ);
  if (isAuthed()) showApp();
})();
