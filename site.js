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
      if (form._honey && form._honey.value) return;
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      button.disabled = true;
      status.className = "form-status";
      status.textContent = "Sending...";
      fetch("https://formsubmit.co/ajax/mohvijayjain12@gmail.com", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(data)
      }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (!res.ok || String(res.j.success) !== "true") throw new Error("send failed");
          form.reset();
          status.className = "form-status ok";
          status.textContent = "Thanks, your message is on its way. I'll reply soon.";
        })
        .catch(function () {
          status.className = "form-status";
          status.innerHTML = "Couldn't send that. Please " + mailto + ".";
        })
        .then(function () { button.disabled = false; });
    });
  }
})();
