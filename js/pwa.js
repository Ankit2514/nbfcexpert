/* NBFCEXPERT Admin PWA — service worker, install prompt, share/copy/QR helpers.
   Works on /admin/index.html (dashboard) and /admin/app.html (download page). */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  function adminUrl() {
    var path = location.pathname;
    var idx = path.toLowerCase().indexOf("/admin/");
    var base = idx >= 0 ? path.slice(0, idx + "/admin/".length) : path.replace(/[^/]*$/, "");
    return location.origin + base + "index.html";
  }
  function appUrl() { return adminUrl().replace(/index\.html$/, "app.html"); }
  function isStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  }
  function toast(msg) {
    var t = document.createElement("div");
    t.className = "toast"; t.textContent = "✓  " + msg;
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add("show"); });
    setTimeout(function () { t.classList.remove("show"); setTimeout(function () { t.remove(); }, 380); }, 2800);
  }

  /* service worker */
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () { /* http/local file — ignore */ });
    });
  }

  /* install prompt */
  var deferred = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); deferred = e;
    $$("[data-install-app]").forEach(function (b) { b.classList.add("ready"); });
  });
  window.addEventListener("appinstalled", function () {
    deferred = null; toast("NBFC Admin app installed ✓");
    $$("[data-install-status]").forEach(function (el) { el.textContent = "✅ Installed — open it from your home screen."; });
  });

  function showManualSteps() {
    var steps = $("[data-install-steps]");
    if (steps) { steps.hidden = false; steps.scrollIntoView({ behavior: "smooth", block: "center" }); }
    var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    $$("[data-ios-step]").forEach(function (el) { el.hidden = !isIOS; });
    $$("[data-android-step]").forEach(function (el) { el.hidden = !!isIOS; });
    if (!steps) toast(isIOS ? "On iPhone: Share → Add to Home Screen" : "On Android: Chrome menu ⋮ → Install app / Add to Home screen");
  }

  $$("[data-install-app]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (isStandalone()) { toast("You're already using the installed app ✓"); return; }
      if (deferred) {
        deferred.prompt();
        deferred.userChoice.then(function (choice) {
          if (choice.outcome === "accepted") toast("Installing NBFC Admin…");
          deferred = null;
        });
      } else showManualSteps();
    });
  });

  /* status line */
  $$("[data-install-status]").forEach(function (el) {
    el.textContent = isStandalone()
      ? "✅ You're using the installed app."
      : "Not installed yet — tap Install, or scan the QR code with your phone.";
  });

  /* copy / share links */
  $$("[data-copy-admin-link]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var link = btn.getAttribute("data-copy-admin-link") === "app" ? appUrl() : adminUrl();
      if (navigator.clipboard) navigator.clipboard.writeText(link).then(function () { toast("Link copied ✓ Share it to your phone"); });
      else toast(link);
    });
  });
  $$("[data-share-admin]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var data = { title: "NBFCEXPERT Admin App", text: "Install the NBFCEXPERT Admin app — manage enquiries, tickets & visitors from your phone.", url: appUrl() };
      if (navigator.share) navigator.share(data).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(appUrl()).then(function () { toast("Download link copied ✓"); });
    });
  });

  /* QR codes (desktop → phone) */
  $$("[data-admin-qr]").forEach(function (img) {
    img.src = "https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&color=06224a&data=" + encodeURIComponent(adminUrl());
    img.alt = "QR code to open NBFCEXPERT Admin on your phone";
  });
  $$("[data-admin-link-text]").forEach(function (el) { el.textContent = adminUrl(); });
  $$("[data-app-link]").forEach(function (a) { a.href = appUrl(); });
  $$("[data-dashboard-link]").forEach(function (a) { a.href = adminUrl(); });
})();
