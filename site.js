// Mohvijay Jain: small, purposeful motion only.
(function () {
  var root = document.documentElement;
  root.classList.remove("no-js");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Reveal sections and draw hand annotations as they scroll into view
  var targets = document.querySelectorAll(".reveal, .draw");
  if (reduce || !("IntersectionObserver" in window)) {
    targets.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
    targets.forEach(function (el) { io.observe(el); });
  }

  // Contents rows are <details>: open the one a link or the URL points at
  var openFor = function (id) {
    var el = id && document.getElementById(id);
    if (!el) return null;
    var d = el.tagName === "DETAILS" ? el : el.closest("details.ch-item");
    if (d && !d.open) d.open = true;
    return el;
  };
  if (location.hash) openFor(decodeURIComponent(location.hash.slice(1)));
  window.addEventListener("hashchange", function () {
    var el = openFor(decodeURIComponent(location.hash.slice(1)));
    // Wait a frame so the opened panel has its height before we scroll.
    if (el) requestAnimationFrame(function () { el.scrollIntoView({ block: "start", behavior: "instant" }); });
  });

  // Sticky masthead: keep anchor jumps clear of it
  var head = document.querySelector(".masthead");
  if (head) {
    var setNav = function () { root.style.setProperty("--navh", head.offsetHeight + "px"); };
    setNav();
    window.addEventListener("resize", setNav);
    if (location.hash) {
      var t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (t) {
        // Web fonts and images change the layout after the first jump, so re-align once they settle.
        var moved = false;
        window.addEventListener("wheel", function () { moved = true; }, { once: true, passive: true });
        window.addEventListener("touchstart", function () { moved = true; }, { once: true, passive: true });
        window.addEventListener("keydown", function () { moved = true; }, { once: true });
        var align = function () { if (!moved) t.scrollIntoView({ block: "start", behavior: "instant" }); };
        setTimeout(align, 0);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setNav(); align(); });
        window.addEventListener("load", function () { setNav(); align(); });
      }
    }
  }

  // Home page: underline the nav item for the section in view
  var spyLinks = document.querySelectorAll(".menu a[data-spy]");
  if (spyLinks.length && "IntersectionObserver" in window) {
    var mark = function (id) {
      spyLinks.forEach(function (a) {
        if (a.getAttribute("data-spy") === id) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    };
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) mark(e.target.id); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    spyLinks.forEach(function (a) {
      var sec = document.getElementById(a.getAttribute("data-spy"));
      if (sec) spy.observe(sec);
    });
  }

  // Before / after comparison slider (GeoSight)
  document.querySelectorAll(".compare").forEach(function (box) {
    var input = box.querySelector("input[type=range]");
    if (!input) return;
    var set = function () { box.style.setProperty("--pos", input.value + "%"); };
    input.addEventListener("input", set);
    set();
  });

  // Contact form: send through FormSubmit, show the result inline
  var form = document.getElementById("contact-form");
  if (form && window.fetch) {
    var status = form.querySelector(".form-status");
    var button = form.querySelector("button[type=submit]");
    var mailto = '<a href="mailto:mohvijayjain12@gmail.com">email me directly</a>';
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (form.botcheck && form.botcheck.checked) return;
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      button.disabled = true;
      status.className = "form-status";
      status.textContent = "Sending...";
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        signal: ctrl ? ctrl.signal : undefined,
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(data)
      }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (!res.ok || String(res.j.success) !== "true") { if (window.console) console.warn("Web3Forms:", res.j && res.j.message); throw new Error("send failed"); }
          form.reset();
          document.dispatchEvent(new Event("portfolio:contact-sent"));
          status.className = "form-status ok";
          status.textContent = "Thanks, your message is on its way. I'll reply soon.";
        })
        .catch(function () {
          status.className = "form-status";
          status.innerHTML = "Couldn't send that. Please " + mailto + ".";
        })
        .then(function () { clearTimeout(timer); button.disabled = false; });
    });
  }
  document.querySelectorAll(".gloss").forEach(function (term) {
    const button = term.querySelector("button");
    const tip = term.querySelector('[role="tooltip"]');
    function show() {
      tip.hidden = false;
      const x = term.getBoundingClientRect().left;
      const rightLimit = document.documentElement.clientWidth - tip.offsetWidth - 12;
      tip.style.left = Math.min(0, rightLimit - x) + "px";
    }
    function hide() { tip.hidden = true; }
    term.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "mouse") show();
    });
    term.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse" && !button.matches(":focus-visible")) hide();
    });
    button.addEventListener("focus", function () {
      if (button.matches(":focus-visible")) show();
    });
    button.addEventListener("click", show);
    button.addEventListener("blur", hide);
    document.addEventListener("pointerdown", function (e) {
      if (!term.contains(e.target)) hide();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") hide();
    });
    window.addEventListener("resize", hide);
  });

  // Only the published portfolio loads GA4, and only after opt-in.
  function setupAnalytics() {
    var id = "G-5S9FY9VKJC"; // GA4 web stream measurement ID
    if (!id || location.hostname !== "mohvijayjain.github.io") return;
    var key = "portfolio-analytics";
    var enabled = false;
    var choice;
    try { choice = localStorage.getItem(key); } catch (_) {}

    function tag() { window.dataLayer.push(arguments); }
    function start() {
      if (enabled) return;
      enabled = true;
      window.dataLayer = window.dataLayer || [];
      tag("consent", "default", {
        analytics_storage: "granted", ad_storage: "denied",
        ad_user_data: "denied", ad_personalization: "denied"
      });
      tag("js", new Date());
      tag("config", id, { allow_google_signals: false, allow_ad_personalization_signals: false });
      var script = document.createElement("script");
      script.async = true;
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
      document.head.appendChild(script);
    }
    function track(event) {
      if (enabled) tag("event", event);
    }

    var settings = document.createElement("button");
    settings.className = "analytics-settings";
    settings.textContent = "Analytics settings";
    document.querySelector(".small-print").appendChild(settings);
    var panel = document.createElement("aside");
    panel.className = "analytics-choice";
    panel.setAttribute("aria-label", "Analytics preferences");
    panel.innerHTML = '<p>Allow Google Analytics cookies to measure visits, project views and link clicks? You can change this in the footer.</p><button type="button">Decline</button><button type="button">Allow</button>';
    panel.hidden = choice === "yes" || choice === "no";
    document.body.appendChild(panel);
    var buttons = panel.querySelectorAll("button");
    settings.onclick = function () { panel.hidden = false; buttons[0].focus(); };
    function choose(value) {
      try { localStorage.setItem(key, value); } catch (_) {}
      panel.hidden = true;
      if (value === "yes") start();
      else if (enabled) {
        enabled = false;
        window["ga-disable-" + id] = true;
        tag("consent", "update", { analytics_storage: "denied" });
        document.cookie.split(";").forEach(function (cookie) {
          var name = cookie.trim().split("=")[0];
          if (name === "_ga" || name === "_ga_" + id.slice(2)) {
            document.cookie = name + "=; Max-Age=0; Path=/; Domain=" + location.hostname;
          }
        });
        location.reload();
      }
    }
    buttons[0].onclick = function () { choose("no"); };
    buttons[1].onclick = function () { choose("yes"); };
    if (choice === "yes") start();

    var projects = { "ch-scholarrag": "scholarrag", "ch-sentinel": "vigil",
      "ch-munim": "munim", "ch-geosight": "geosight", "ch-netrax": "netrax" };
    document.querySelectorAll("details.ch-item").forEach(function (item) {
      item.addEventListener("toggle", function () {
        if (item.open && projects[item.id]) track("open_" + projects[item.id]);
      });
    });
    document.addEventListener("click", function (e) {
      var link = e.target.closest("a[href]");
      if (!link) return;
      if (link.pathname.endsWith("/Mohvijay_Jain_Resume.pdf")) track("resume_click");
      else if (link.hostname === "github.com") track("github_click");
      else if (link.hostname === "www.linkedin.com") track("linkedin_click");
      else if (link.protocol === "mailto:") track("email_click");
    });
    document.addEventListener("portfolio:contact-sent", function () { track("contact_success"); });
  }
  setupAnalytics();
})();
