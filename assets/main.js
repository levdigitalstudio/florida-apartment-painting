(function () {
  var S = window.SITE || {}, root = document.documentElement, he = root.lang === "he";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var t = function (en, h) { return he ? h : en; };
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
                set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* business details from config.js */
  var val = {
    name: he ? (S.nameHe || S.nameEn) : (S.nameEn || S.nameHe),
    phone: S.phone, email: S.email,
    area: he ? (S.areaHe || S.areaEn) : (S.areaEn || S.areaHe),
    hours: he ? (S.hoursHe || S.hoursEn) : (S.hoursEn || S.hoursHe)
  };
  $$("[data-biz]").forEach(function (el) {
    var v = val[el.dataset.biz];
    if (!v) return;
    el.textContent = v;
    el.classList.remove("ph");
  });
  /* optional details stay hidden until they are filled in */
  $$("[data-opt]").forEach(function (el) { if (!val[el.dataset.opt]) el.hidden = true; });
  if (val.name) document.title += " | " + val.name;
  var tel = (S.phone || "").replace(/[^\d+]/g, "");
  $$("[data-tel]").forEach(function (a) { if (tel) a.href = "tel:" + tel; });
  $$("[data-mail]").forEach(function (a) { if (S.email) a.href = "mailto:" + S.email; });
  $$("[data-wa]").forEach(function (a) {
    if (S.whatsapp) { a.href = "https://wa.me/" + S.whatsapp.replace(/\D/g, ""); a.hidden = false; }
  });

  /* menu */
  var mb = $(".menu"), nav = $(".top nav");
  mb.addEventListener("click", function () {
    mb.setAttribute("aria-expanded", nav.classList.toggle("open"));
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("open")) { nav.classList.remove("open"); mb.setAttribute("aria-expanded", false); mb.focus(); }
  });

  /* wall color: repaints the room and re-themes the whole site */
  var paint = $(".paint"), hero = $(".hero"), timer;
  function setColor(id, animate, keep) {
    if (!keep) store.set("wall", id);
    if (paint && animate && !calm) {
      clearTimeout(timer);
      hero.style.backgroundColor = getComputedStyle(root).getPropertyValue("--wall");
      paint.classList.remove("go");
      root.dataset.color = id;
      var c = getComputedStyle(root).getPropertyValue("--wall");
      $$("i", paint).forEach(function (i) { i.style.background = c; });
      void paint.offsetWidth;
      paint.classList.add("go");
      timer = setTimeout(function () { hero.style.backgroundColor = ""; paint.classList.remove("go"); }, 1400);
    } else root.dataset.color = id;
    $$("[name=wall]").forEach(function (r) { r.checked = r.value === id; });
    var sel = $("#color"); if (sel) sel.value = id;
  }
  $$("[name=wall]").forEach(function (r) { r.addEventListener("change", function () { setColor(r.value, true); }); });
  setColor(root.dataset.color || "flamingo", false, true);
  if ($("#color") && !store.get("wall")) $("#color").value = "";
  if ($("#color")) $("#color").addEventListener("change", function () { if (this.value) setColor(this.value); });

  /* keep the reader's place when switching language */
  $$("[data-lang]").forEach(function (a) {
    a.addEventListener("click", function () {
      try { sessionStorage.setItem("pos", scrollY / Math.max(1, root.scrollHeight - innerHeight)); } catch (e) {}
    });
  });
  addEventListener("load", function () {
    try {
      var p = sessionStorage.getItem("pos"); sessionStorage.removeItem("pos");
      if (p !== null) scrollTo({ top: p * (root.scrollHeight - innerHeight), behavior: "instant" });
    } catch (e) {}
  });

  /* before / after */
  $$(".ba input").forEach(function (i) {
    var f = function () { i.parentNode.style.setProperty("--p", i.value + "%"); };
    i.addEventListener("input", f); f();
  });

  /* clips play only while visible, and can be paused */
  var vids = $$("video[data-loop]"), vb = $(".vbtn"), off = calm;
  if (vids.length) {
    var label = function () { vb.textContent = off ? t("Play videos", "הפעלת הסרטונים") : t("Pause videos", "עצירת הסרטונים"); };
    var seen = new Set();
    var sync = function () { vids.forEach(function (v) { if (!off && seen.has(v)) { var p = v.play(); if (p) p.catch(function () {}); } else v.pause(); }); };
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); });
      sync();
    }, { threshold: .2 });
    vids.forEach(function (v) { io.observe(v); });
    vb.addEventListener("click", function () { off = !off; label(); sync(); });
    label();
  }

  /* paint calculator: 350-400 sq ft per gallon */
  var calc = $(".calc");
  if (calc) {
    var run = function () {
      var n = function (id) { return Math.max(0, parseFloat($("#" + id).value) || 0); };
      var wall = Math.max(0, 2 * (n("c-l") + n("c-w")) * n("c-h") - 21 * n("c-d") - 15 * n("c-n"));
      var a = wall * n("c-c"), hi = Math.ceil(a / 350 * 2) / 2, lo = Math.ceil(a / 400 * 2) / 2;
      var g = lo === hi ? String(hi) : lo + "–" + hi;
      $("output", calc).innerHTML = t("<bdi>" + g + "</bdi> gallons", "<bdi dir=ltr>" + g + "</bdi> גלונים");
      $("#c-area").textContent = Math.round(wall).toLocaleString("en-US");
    };
    calc.addEventListener("input", run); run();
  }

  /* quote form */
  var form = $("form.q");
  if (form) {
    var done = $(".done");
    var check = function (el) {
      var bad = "";
      if (el.required && !el.value.trim()) bad = el.dataset.msg;
      else if (el.type === "email" && el.value && !el.checkValidity()) bad = t("Check the email address, for example name@mail.com.", "כדאי לבדוק את כתובת המייל, למשל name@mail.com.");
      el.setAttribute("aria-invalid", !!bad);
      $("#" + el.id + "-e").textContent = bad;
      return !bad;
    };
    var need = ["f-name", "f-phone", "f-email", "f-city"].map(function (i) { return $("#" + i); });
    need.forEach(function (el) { el.addEventListener("blur", function () { if (el.value || el.getAttribute("aria-invalid") === "true") check(el); }); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      done.textContent = "";
      var bad = need.filter(function (el) { return !check(el); });
      if (bad.length) { bad[0].focus(); return; }
      var data = {}, lines = [];
      $$("[data-l]", form).forEach(function (el) {
        var v = el.tagName === "FIELDSET" ? $$("input:checked", el).map(function (c) { return c.value; }).join(", ")
              : el.tagName === "SELECT" ? el.options[el.selectedIndex].text : el.value.trim();
        if (v) { data[el.dataset.l] = v; lines.push(el.dataset.l + ": " + v); }
      });
      var text = lines.join("\n"), subj = t("Painting quote request", "בקשה להצעת מחיר לצביעה");
      var msg = function (s, showText) {
        done.textContent = "";
        var p = document.createElement("p"); p.textContent = s; done.appendChild(p);
        if (showText) { var pre = document.createElement("pre"); pre.textContent = text; done.appendChild(pre); }
        done.focus();
      };
      if (S.formEndpoint) {
        var b = $("[type=submit]", form); b.disabled = true;
        fetch(S.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) })
          .then(function (r) { if (!r.ok) throw 0; form.reset(); setColor(store.get("wall") || "flamingo"); msg(t("Your request was sent.", "הבקשה נשלחה.")); })
          .catch(function () { msg(t("The request didn't go through. Try again, or copy the text below and send it to us.", "הבקשה לא נשלחה. אפשר לנסות שוב, או להעתיק את הטקסט ולשלוח אלינו."), true); })
          .finally(function () { b.disabled = false; });
      } else if (S.email) {
        location.href = "mailto:" + S.email + "?subject=" + encodeURIComponent(subj) + "&body=" + encodeURIComponent(text);
        msg(t("Your email app should open with the request filled in. Press send there to finish. If nothing opened, copy this text and email it to us.", "תוכנת המייל אמורה להיפתח עם הבקשה מוכנה, ונשאר ללחוץ בה על שליחה. אם דבר לא נפתח, אפשר להעתיק את הטקסט ולשלוח אלינו במייל."), true);
      } else if (S.whatsapp) {
        var url = "https://wa.me/" + S.whatsapp.replace(/\D/g, "") + "?text=" + encodeURIComponent(subj + "\n" + text);
        window.open(url, "_blank", "noopener");
        msg(t("WhatsApp should open with your request written out. Press send there to finish. If nothing opened, call us or copy this text into a message.", "וואטסאפ אמור להיפתח עם הבקשה כתובה, ונשאר ללחוץ בו על שליחה. אם דבר לא נפתח, אפשר להתקשר או להעתיק את הטקסט להודעה."), true);
      } else {
        msg(t("This form isn't connected yet: add an email address or WhatsApp number in assets/config.js. This is what it will send:", "הטופס עוד לא מחובר: יש להוסיף מייל או מספר וואטסאפ בקובץ assets/config.js. זה מה שיישלח:"), true);
      }
    });
  }
})();
