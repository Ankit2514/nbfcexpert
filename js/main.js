(function () {
  var CONFIG = {
    leadEmail: "hello@nbfcexpert.in",
    formEndpoint: ""
  };

  var yearNodes = document.querySelectorAll("[data-year]");
  for (var y = 0; y < yearNodes.length; y += 1) {
    yearNodes[y].textContent = String(new Date().getFullYear());
  }

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    var links = nav.querySelectorAll("a");
    for (var i = 0; i < links.length; i += 1) {
      links[i].addEventListener("click", function () {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    }
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  var forms = document.querySelectorAll("form.lead-form");
  for (var f = 0; f < forms.length; f += 1) {
    bindForm(forms[f]);
  }

  function bindForm(form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      clearErrors(form);
      var data = readForm(form);
      if (data.fax) {
        showSuccess(form, data, "silent");
        return;
      }
      var errors = validate(data);
      var names = Object.keys(errors);
      if (names.length) {
        showErrors(form, errors);
        return;
      }
      var endpoint = form.getAttribute("data-endpoint") || CONFIG.formEndpoint;
      var submit = form.querySelector("[type=submit]");
      submit.disabled = true;
      if (endpoint) {
        fetch(endpoint, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload(data))
        })
          .then(function (response) {
            if (!response.ok) {
              throw new Error("Request failed");
            }
            showSuccess(form, data, "endpoint");
          })
          .catch(function () {
            showFormError(
              form,
              "We could not send that just now. Write to " + CONFIG.leadEmail + " and we will take it from there."
            );
          })
          .then(function () {
            submit.disabled = false;
          });
        return;
      }
      openMail(data);
      showSuccess(form, data, "mail");
      submit.disabled = false;
    });
  }

  function readForm(form) {
    var fields = ["name", "email", "phone", "organisation", "org_type", "city", "service", "volume", "message", "fax"];
    var data = {};
    for (var i = 0; i < fields.length; i += 1) {
      var field = form.elements[fields[i]];
      data[fields[i]] = field ? String(field.value || "").trim() : "";
    }
    data.consent = Boolean(form.elements.consent && form.elements.consent.checked);
    return data;
  }

  function validate(data) {
    var errors = {};
    if (data.name.length < 2) errors.name = "Enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = "Enter a work email.";
    var digits = data.phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 13) errors.phone = "Enter a number we can call.";
    if (data.organisation.length < 2) errors.organisation = "Enter the organisation name.";
    if (!data.org_type) errors.org_type = "Select the type of organisation.";
    if (!data.service) errors.service = "Select the work you want to discuss.";
    if (!data.consent) errors.consent = "Confirm that we may contact you about this enquiry.";
    return errors;
  }

  function showErrors(form, errors) {
    var first = null;
    var names = Object.keys(errors);
    for (var i = 0; i < names.length; i += 1) {
      var name = names[i];
      var field = form.elements[name];
      if (!field) continue;
      var wrap = field.closest(".field, .check");
      if (wrap) wrap.classList.add("has-error");
      if (field.setAttribute) field.setAttribute("aria-invalid", "true");
      var hint = document.createElement("p");
      hint.className = "field-error";
      hint.textContent = errors[name];
      if (wrap) wrap.appendChild(hint);
      if (!first) first = field;
    }
    if (first && first.focus) first.focus();
  }

  function clearErrors(form) {
    var marked = form.querySelectorAll(".has-error");
    for (var i = 0; i < marked.length; i += 1) marked[i].classList.remove("has-error");
    var hints = form.querySelectorAll(".field-error");
    for (var h = 0; h < hints.length; h += 1) hints[h].remove();
    var invalid = form.querySelectorAll("[aria-invalid]");
    for (var n = 0; n < invalid.length; n += 1) invalid[n].removeAttribute("aria-invalid");
    var status = form.querySelector(".form-status");
    if (status) {
      status.hidden = true;
      status.textContent = "";
    }
  }

  function showFormError(form, message) {
    var status = form.querySelector(".form-status");
    if (!status) return;
    status.hidden = false;
    status.textContent = message;
  }

  function payload(data) {
    return {
      name: data.name,
      email: data.email,
      phone: data.phone,
      organisation: data.organisation,
      org_type: data.org_type,
      city: data.city,
      service: data.service,
      volume: data.volume,
      message: data.message,
      _subject: "Enquiry from " + oneLine(data.organisation)
    };
  }

  function briefText(data) {
    var lines = [
      "NBFCEXPERT enquiry",
      "",
      "Name: " + data.name,
      "Work email: " + data.email,
      "Mobile: " + data.phone,
      "Organisation: " + data.organisation,
      "Type: " + data.org_type
    ];
    if (data.city) lines.push("City: " + data.city);
    lines.push("Need: " + data.service);
    if (data.volume) lines.push("Monthly volume: " + data.volume);
    if (data.message) lines.push("", "Note:", data.message);
    return lines.join("\n");
  }

  function mailtoUrl(data) {
    var subject = "Enquiry from " + oneLine(data.organisation);
    return (
      "mailto:" +
      CONFIG.leadEmail +
      "?subject=" +
      encodeURIComponent(subject) +
      "&body=" +
      encodeURIComponent(briefText(data))
    );
  }

  function openMail(data) {
    var link = document.createElement("a");
    link.href = mailtoUrl(data);
    link.rel = "nofollow";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function oneLine(value) {
    return String(value || "").replace(/[\r\n]+/g, " ").trim();
  }

  function showSuccess(form, data, mode) {
    var success = form.querySelector(".form-success");
    var copy = success.querySelector(".success-copy");
    var pre = success.querySelector(".brief-copy");
    var mail = success.querySelector("[data-mail]");
    var copyButton = success.querySelector("[data-copy]");
    pre.textContent = briefText(data);
    mail.href = mailtoUrl(data);
    if (mode === "endpoint") {
      copy.textContent = "Sent. We will reply at " + data.email + " on a business day.";
      mail.hidden = true;
    } else if (mode === "silent") {
      copy.textContent = "Received. If this was a real enquiry, write to " + CONFIG.leadEmail + ".";
      mail.hidden = true;
    } else {
      copy.textContent =
        "A draft to " +
        CONFIG.leadEmail +
        " should be open in your email app. Send it, and we will reply on a business day. If no draft opened, use the button below.";
      mail.hidden = false;
    }
    copyButton.textContent = "Copy the brief";
    copyButton.onclick = function () {
      var text = briefText(data);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          function () {
            copyButton.textContent = "Copied";
          },
          function () {
            copyButton.textContent = "Select the brief above and copy it";
          }
        );
      } else {
        copyButton.textContent = "Select the brief above and copy it";
      }
    };
    form.querySelector(".form-fields").hidden = true;
    success.hidden = false;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    success.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  }
})();
