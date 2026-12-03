/* NBFCEXPERT — shared Compliance Calendar data layer.
   Used by the public calendar (calendar.html) and the Admin Calendar manager.
   Events are stored per-device in localStorage; defaults seed on first use. */
(function () {
  "use strict";
  var KEY = "nbfc_calendar_events_v1";
  var SERVICES = [
    { key: "rbi", label: "RBI / DNBS", icon: "🏛️", color: "#0b4fd8" },
    { key: "bureau", label: "Credit Bureau", icon: "📊", color: "#0ea5a4" },
    { key: "cersai", label: "CERSAI", icon: "🏠", color: "#7c5cff" },
    { key: "ckyc", label: "CKYC", icon: "🪪", color: "#f59e0b" },
    { key: "docs", label: "Documents", icon: "📄", color: "#ef4444" },
    { key: "mis", label: "MIS", icon: "📈", color: "#22c55e" }
  ];
  var COLORS = {}, LABELS = {}, ICONS = {};
  SERVICES.forEach(function (s) { COLORS[s.key] = s.color; LABELS[s.key] = s.label; ICONS[s.key] = s.icon; });

  var DEFAULTS = [
    { id: "def-03-bureau", title: "Bureau data freeze", svc: "bureau", recur: "monthly", day: 3, desc: "Loan-book snapshot frozen; validation checks run before submission." },
    { id: "def-05-ckyc", title: "CKYC upload batch", svc: "ckyc", recur: "monthly", day: 5, desc: "New KYC records uploaded; KIN download and pending queue review." },
    { id: "def-07-bureau", title: "Bureau submission", svc: "bureau", recur: "monthly", day: 7, desc: "Submissions to CIBIL, CRIF High Mark, Equifax & Experian; rejects logged." },
    { id: "def-10-cersai", title: "CERSAI registrations", svc: "cersai", recur: "monthly", day: 10, desc: "New security-interest charges registered; modification requests filed." },
    { id: "def-12-bureau", title: "Bureau rejection queue", svc: "bureau", recur: "monthly", day: 12, desc: "Rejects and disputes worked with the lending team until closure." },
    { id: "def-14-ckyc", title: "CKYC reconciliation", svc: "ckyc", recur: "monthly", day: 14, desc: "KIN vs core-system match; unmatched records cleaned up." },
    { id: "def-15-cersai", title: "CERSAI satisfactions", svc: "cersai", recur: "monthly", day: 15, desc: "Satisfaction filings for closed loans; central register review." },
    { id: "def-18-docs", title: "Documentation cycle", svc: "docs", recur: "monthly", day: 18, desc: "Agreements, ICD papers and board-resolution formats issued/refreshed." },
    { id: "def-20-rbi", title: "RBI data pack", svc: "rbi", recur: "monthly", day: 20, desc: "Return data compiled and maker-checker validation for DNBS filings." },
    { id: "def-22-mis", title: "Portfolio MIS build", svc: "mis", recur: "monthly", day: 22, desc: "Delinquency, collection and portfolio cuts prepared from core exports." },
    { id: "def-25-mis", title: "MIS dashboard release", svc: "mis", recur: "monthly", day: 25, desc: "Monthly compliance & portfolio dashboard shared with management." },
    { id: "def-27-docs", title: "Policy & format check", svc: "docs", recur: "monthly", day: 27, desc: "Fair Practice Code, outsourcing and internal-policy documents checked." },
    { id: "def-28-rbi", title: "Month-end compliance review", svc: "rbi", recur: "monthly", day: 28, desc: "Exception log closed, next month's filing list and board note prepared." },
    { id: "def-q15-rbi", title: "DNBS quarterly filing window", svc: "rbi", recur: "quarterly", day: 15, desc: "Quarterly RBI/DNBS return filed in the applicable window for your layer. Indicative — confirm your entity's due date." },
    { id: "def-q16-cersai", title: "Quarterly register reconciliation", svc: "cersai", recur: "quarterly", day: 16, desc: "Book vs bureau vs CERSAI/CKYC three-way reconciliation for the quarter." },
    { id: "def-a05-rbi", title: "Annual calendar rebuild", svc: "rbi", recur: "annual", month: 4, day: 5, desc: "New financial-year filing calendar, policy reviews and audit plan set up. Indicative." }
  ];

  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (Array.isArray(raw)) return raw;
    } catch (e) {}
    var seed = DEFAULTS.slice();
    save(seed);
    return seed;
  }
  function save(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} }
  function reset() { save(DEFAULTS.slice()); return load(); }

  function eventsForDate(date, list) {
    var y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
    var daysInMonth = new Date(y, m, 0).getDate();
    return (list || []).filter(function (e) {
      if (!e) return false;
      var dayHit = e.day === d || (e.day > daysInMonth && d === daysInMonth);
      if (e.recur === "monthly") return dayHit;
      if (e.recur === "quarterly") return dayHit && [1, 4, 7, 10].indexOf(m) > -1;
      if (e.recur === "annual") return dayHit && e.month === m;
      if (e.recur === "date") return e.date === iso(date);
      return false;
    });
  }
  function iso(date) {
    var p = function (n) { return String(n).padStart(2, "0"); };
    return date.getFullYear() + "-" + p(date.getMonth() + 1) + "-" + p(date.getDate());
  }
  function recurLabel(e) {
    var months = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    if (e.recur === "monthly") return "Monthly · day " + e.day;
    if (e.recur === "quarterly") return "Quarterly (Jan/Apr/Jul/Oct) · day " + e.day;
    if (e.recur === "annual") return "Annual · " + (months[e.month] || "") + " " + e.day;
    if (e.recur === "date") return "One-off · " + (e.date || "");
    return e.recur || "";
  }

  window.NBFC_CAL = {
    KEY: KEY, SERVICES: SERVICES, COLORS: COLORS, LABELS: LABELS, ICONS: ICONS,
    DEFAULTS: DEFAULTS, load: load, save: save, reset: reset,
    eventsForDate: eventsForDate, iso: iso, recurLabel: recurLabel
  };
})();
