/* Iakovos Ellinas · site scripts
   menu, theme, active section, plan of the page, ways-of-working tabs, evidence explorer,
   control map,
   article filter, contact form, photo fallback, print, reveal on scroll.
   Everything is progressive: without JavaScript all content stays visible. */

/* Mobile navigation menu */
(function () {
  var toggle = document.querySelector(".menu-toggle");
  var links = document.querySelector(".nav-links");
  if (!toggle || !links) return;
  toggle.setAttribute("type", "button");

  function setOpen(open) {
    links.classList.toggle("open", open);
    toggle.classList.toggle("active", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  }

  toggle.onclick = function (e) {
    e.preventDefault();
    e.stopPropagation();
    setOpen(!links.classList.contains("open"));
  };

  var items = links.querySelectorAll("a");
  for (var i = 0; i < items.length; i++) {
    items[i].addEventListener("click", function () { setOpen(false); });
  }

  document.addEventListener("click", function (e) {
    if (!links.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && links.classList.contains("open")) { setOpen(false); toggle.focus(); }
  });
})();

/* Light / dark mode toggle (choice is remembered on this device) */
(function () {
  var root = document.documentElement;
  var btn = document.querySelector(".theme-toggle");
  var meta = document.querySelector('meta[name="theme-color"]');
  function apply(t) {
    root.setAttribute("data-theme", t);
    if (btn) {
      btn.setAttribute("aria-label", t === "dark" ? (btn.getAttribute("data-label-light") || "Switch to light mode") : (btn.getAttribute("data-label-dark") || "Switch to dark mode"));
      btn.setAttribute("aria-pressed", t === "dark" ? "true" : "false");
    }
    if (meta) meta.setAttribute("content", "#0c0b09");
  }
  apply(root.getAttribute("data-theme") || "light");
  if (!btn) return;
  btn.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    apply(next);
    try { localStorage.setItem("theme", next); } catch (e) {}
  });
})();

/* Highlight the menu item of the section on screen */
(function () {
  if (!("IntersectionObserver" in window)) return;
  var links = document.querySelectorAll('.nav-links a[href^="#"]');
  var map = {};
  for (var i = 0; i < links.length; i++) map[links[i].getAttribute("href").slice(1)] = links[i];
  var obs = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      for (var k in map) { map[k].classList.remove("is-active"); map[k].removeAttribute("aria-current"); }
      if (map[en.target.id]) { map[en.target.id].classList.add("is-active"); map[en.target.id].setAttribute("aria-current", "true"); }
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("main section[id]").forEach(function (sec) { obs.observe(sec); });
})();

/* The plan of the page. While the hero scrolls away the wall shrinks into the header
   mark, and from then on each bastion fills when its section is reached. */
(function () {
  var root = document.documentElement;
  var mark = document.querySelector(".plan-mark");
  var marks = mark ? Array.prototype.slice.call(mark.querySelectorAll(".m-b")) : [];
  var secs = marks.map(function (m) { return document.getElementById(m.getAttribute("data-s")); });
  var fly = document.querySelector(".plan-fly"), box = document.querySelector(".plan"), hero = document.querySelector(".hero");
  if (!mark || !box || !fly || !secs[0]) return;
  var still = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var gates = box.querySelector(".gates"), photo = box.querySelector(".exhibit");
  var texts = fly.querySelectorAll("text, .p-rays");
  var g = null, queued = false;

  function measure() {
    var b = box.getBoundingClientRect(), y = window.pageYOffset, m = mark.getBoundingClientRect();
    var cy = b.top + y + b.height / 2, my = m.top + m.height / 2;
    /* it lands when its centre reaches the header, so it only has to move sideways */
    g = { cx: b.left + b.width / 2, w: b.width, mx: m.left + m.width / 2, mw: m.width,
          from: Math.max(0, cy - window.innerHeight * 0.5), to: cy - my };
    draw();
  }
  function draw() {
    queued = false;
    var y = window.pageYOffset, line = y + window.innerHeight * 0.55;
    secs.forEach(function (s, i) { marks[i].classList.toggle("on", s.getBoundingClientRect().top + y <= line); });
    if (still || !g.mw) return;
    var p = Math.min(1, Math.max(0, (y - g.from) / Math.max(1, g.to - g.from)));
    /* the star spans 880 of the 1200 units of the drawing */
    var scale = 1 + (g.mw / (g.w * 880 / 1200) - 1) * p;
    fly.style.transform = p === 0 ? "" : "translateX(" + ((g.mx - g.cx) * p).toFixed(1) + "px) scale(" + scale.toFixed(4) + ")";
    fly.classList.toggle("is-flying", p > 0.5);
    var fade = String(Math.max(0, 1 - p * 3));
    if (gates) gates.style.opacity = fade;
    if (photo) photo.style.opacity = String(Math.max(0, 1 - p * 4));
    for (var i = 0; i < texts.length; i++) texts[i].style.opacity = p === 0 ? "" : fade;
    root.classList.toggle("is-docked", p >= 1);
    fly.style.visibility = p >= 1 ? "hidden" : "";
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
  if (!still) {
    root.classList.add("js-fly");
    if (window.pageYOffset < 40) root.classList.add("js-draw");
  }
  measure();
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", measure);
  window.addEventListener("load", measure);
})();

/* Small helper: arrow-key movement inside a set of tabs */
function ieTabKeys(tabs, select) {
  tabs.forEach(function (tab, i) {
    tab.addEventListener("keydown", function (e) {
      var k = e.key, n = null;
      if (k === "ArrowRight" || k === "ArrowDown") n = (i + 1) % tabs.length;
      else if (k === "ArrowLeft" || k === "ArrowUp") n = (i - 1 + tabs.length) % tabs.length;
      else if (k === "Home") n = 0;
      else if (k === "End") n = tabs.length - 1;
      if (n === null) return;
      e.preventDefault();
      select(n);
      tabs[n].focus();
    });
  });
}

/* Ways of working: the three cards become tabs */
(function () {
  var box = document.querySelector(".modes");
  if (!box) return;
  var modes = Array.prototype.slice.call(box.querySelectorAll(".mode"));
  if (modes.length < 2) return;
  var bar = document.createElement("div");
  bar.className = "mode-tabs";
  bar.setAttribute("role", "tablist");
  bar.setAttribute("aria-label", box.getAttribute("data-label") || "Ways I work");
  var tabs = [];
  modes.forEach(function (mode, i) {
    var label = (mode.querySelector(".mode-num") || {}).textContent || "";
    var parts = label.split("/");
    var num = parts.length > 1 ? parts[0].trim() : "0" + (i + 1);
    var name = parts.length > 1 ? parts.slice(1).join("/").trim() : label.trim();
    var tab = document.createElement("button");
    tab.type = "button";
    tab.className = "mode-tab";
    tab.id = "mode-tab-" + i;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", "mode-panel-" + i);
    var small = document.createElement("small");
    small.textContent = num;
    tab.appendChild(small);
    tab.appendChild(document.createTextNode(name));
    tab.addEventListener("click", function () { select(i); });
    bar.appendChild(tab);
    tabs.push(tab);
    mode.id = "mode-panel-" + i;
    mode.setAttribute("role", "tabpanel");
    mode.setAttribute("aria-labelledby", tab.id);
    mode.setAttribute("tabindex", "0");
  });
  function select(n) {
    tabs.forEach(function (t, i) {
      var on = i === n;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.setAttribute("tabindex", on ? "0" : "-1");
      modes[i].hidden = !on;
    });
  }
  box.parentNode.insertBefore(bar, box);
  box.classList.add("is-tabs");
  select(0);
  ieTabKeys(tabs, select);
})();

/* Evidence map: the table becomes an explorer (the table stays for print and no-JS) */
(function () {
  var wrap = document.querySelector(".ev-wrap");
  var table = wrap && wrap.querySelector(".ev-table");
  if (!table) return;
  var heads = Array.prototype.map.call(table.querySelectorAll("thead th"), function (th) { return th.textContent.trim(); });
  var rows = Array.prototype.slice.call(table.querySelectorAll("tbody tr"));
  if (!rows.length) return;

  var ex = document.createElement("div");
  ex.className = "ev-explorer";
  var caps = document.createElement("div");
  caps.className = "ev-caps";
  caps.setAttribute("role", "tablist");
  caps.setAttribute("aria-orientation", "vertical");
  caps.setAttribute("aria-label", wrap.getAttribute("data-pick") || "Choose a capability");
  var detail = document.createElement("div");
  detail.className = "ev-detail";
  detail.id = "ev-detail";
  detail.setAttribute("role", "tabpanel");
  detail.setAttribute("tabindex", "0");
  ex.appendChild(caps);
  ex.appendChild(detail);

  var tabs = [];
  rows.forEach(function (row, i) {
    var name = row.querySelector("th").textContent.trim();
    var b = document.createElement("button");
    b.type = "button";
    b.className = "ev-cap";
    b.id = "ev-cap-" + i;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-controls", "ev-detail");
    b.textContent = name;
    b.addEventListener("click", function () {
      select(i);
      /* on a phone the answer sits below the list: bring it into view */
      if (detail.getBoundingClientRect().top > window.innerHeight * 0.7) detail.scrollIntoView({ block: "center" });
    });
    caps.appendChild(b);
    tabs.push(b);
  });

  function select(n) {
    tabs.forEach(function (t, i) {
      var on = i === n;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.setAttribute("tabindex", on ? "0" : "-1");
    });
    detail.setAttribute("aria-labelledby", tabs[n].id);
    var row = rows[n];
    var cells = row.querySelectorAll("td");
    while (detail.firstChild) detail.removeChild(detail.firstChild);
    var h = document.createElement("h4");
    h.textContent = row.querySelector("th").textContent.trim();
    var count = document.createElement("small");
    count.textContent = (n + 1) + " / " + rows.length;
    h.appendChild(count);
    detail.appendChild(h);
    var dl = document.createElement("dl");
    dl.className = "ev-list";
    Array.prototype.forEach.call(cells, function (td, i) {
      var r = document.createElement("div");
      r.className = "ev-row";
      var dt = document.createElement("dt");
      dt.textContent = heads[i + 1] || td.getAttribute("data-label") || "";
      var dd = document.createElement("dd");
      for (var c = td.firstChild; c; c = c.nextSibling) dd.appendChild(c.cloneNode(true));
      if (td.querySelector(".ev-none") && td.textContent.trim().length <= 2) dd.className = "is-none";
      r.appendChild(dt);
      r.appendChild(dd);
      dl.appendChild(r);
    });
    detail.appendChild(dl);
    detail.classList.remove("is-new");
    void detail.offsetWidth;
    detail.classList.add("is-new");
  }

  wrap.parentNode.insertBefore(ex, wrap);
  var sec = wrap.closest ? wrap.closest("section") : null;
  if (sec) sec.classList.add("has-explorer");
  select(0);
  ieTabKeys(tabs, select);
})();

/* Incidents on the walls: one wall, eleven controls, three incidents.
   The bastions of the controls that matter light up (without JS the three
   incidents are simply listed one after the other). */
(function () {
  var box = document.querySelector(".inc");
  var plan = document.querySelector(".plan-svg");
  if (!box || !plan) return;
  var NS = "http://www.w3.org/2000/svg";
  var cases = Array.prototype.slice.call(box.querySelectorAll(".inc-case"));
  var ids = box.getAttribute("data-controls").split(" ");
  function svgEl(tag, cls, parent) { var e = document.createElementNS(NS, tag); if (cls) e.setAttribute("class", cls); parent.appendChild(e); return e; }

  var bar = document.createElement("div");
  bar.className = "mode-tabs inc-tabs";
  bar.setAttribute("role", "tablist");
  bar.setAttribute("aria-label", box.getAttribute("data-pick"));

  var wall = document.createElement("div");
  wall.className = "inc-wall";
  wall.setAttribute("aria-hidden", "true");
  var svg = svgEl("svg", "", wall);
  svg.setAttribute("viewBox", "-424 -428 848 838");
  Array.prototype.forEach.call(plan.querySelectorAll(".p-ground, .p-curtain"), function (n) {
    svgEl("path", n.getAttribute("class"), svg).setAttribute("d", n.getAttribute("d"));
  });
  var towers = {};
  Array.prototype.forEach.call(plan.querySelectorAll(".p-b"), function (b, i) {
    var g = svgEl("g", "inc-b", svg), a = -Math.PI / 2 + i * 2 * Math.PI / 11;
    svgEl("path", "", g).setAttribute("d", b.querySelector("path").getAttribute("d"));
    var t = svgEl("text", "", g);
    t.setAttribute("x", (Math.cos(a) * 246).toFixed(1));
    t.setAttribute("y", (Math.sin(a) * 240 + 10).toFixed(1));
    t.setAttribute("text-anchor", "middle");
    t.textContent = ids[i];
    towers[ids[i]] = g;
  });
  var num = svgEl("text", "inc-num", svg), of = svgEl("text", "inc-of", svg);
  num.setAttribute("y", "28"); of.setAttribute("y", "76");
  num.setAttribute("text-anchor", "middle"); of.setAttribute("text-anchor", "middle");
  of.textContent = box.getAttribute("data-of");

  var tabs = cases.map(function (c, i) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "mode-tab"; b.id = "inc-tab-" + i;
    b.textContent = c.getAttribute("data-tab");
    b.setAttribute("role", "tab"); b.setAttribute("aria-controls", "inc-" + i);
    b.addEventListener("click", function () { select(i); });
    c.id = "inc-" + i;
    c.setAttribute("role", "tabpanel"); c.setAttribute("tabindex", "0"); c.setAttribute("aria-labelledby", b.id);
    Array.prototype.forEach.call(c.querySelectorAll("[data-c]"), function (li) {
      var g = towers[li.getAttribute("data-c")];
      li.addEventListener("mouseenter", function () { g.classList.add("is-hot"); });
      li.addEventListener("mouseleave", function () { g.classList.remove("is-hot"); });
    });
    bar.appendChild(b);
    return b;
  });
  function select(n) {
    var on = Array.prototype.map.call(cases[n].querySelectorAll("[data-c]"), function (li) { return li.getAttribute("data-c"); });
    tabs.forEach(function (t, i) {
      t.setAttribute("aria-selected", i === n ? "true" : "false");
      t.setAttribute("tabindex", i === n ? "0" : "-1");
      cases[i].hidden = i !== n;
    });
    ids.forEach(function (id) { towers[id].classList.toggle("is-on", on.indexOf(id) > -1); towers[id].classList.remove("is-hot"); });
    num.textContent = on.length;
  }
  box.insertBefore(wall, box.firstChild);
  box.insertBefore(bar, wall);
  box.classList.add("is-live");
  select(0);
  ieTabKeys(tabs, select);
})();

/* Control map: the table becomes a map with one line per linked requirement
   (the table stays for print and no-JS) */
(function () {
  var wrap = document.querySelector(".cm-wrap");
  var table = wrap && wrap.querySelector(".cm-table");
  if (!table) return;
  var NS = "http://www.w3.org/2000/svg";
  var fws = Array.prototype.slice.call(table.querySelectorAll("thead th"), 1).map(function (th) { return th.textContent.trim(); });
  var rows = Array.prototype.map.call(table.querySelectorAll("tbody tr"), function (tr) {
    return {
      id: tr.querySelector(".cm-id").textContent, name: tr.querySelector(".cm-name").textContent,
      cells: Array.prototype.map.call(tr.querySelectorAll("td"), function (td) {
        var none = td.querySelector(".cm-none");
        return none ? { n: 0, text: none.getAttribute("aria-label") } : { n: td.textContent.split(", ").length, text: td.textContent };
      })
    };
  });
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  var map = el("div", "cm"), now = el("p", "cm-now"), nowName = el("span"), nowCount = el("small");
  nowName.lang = "en";
  now.setAttribute("aria-live", "polite");
  now.appendChild(nowName); now.appendChild(nowCount);
  var svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "cm-lines"); svg.setAttribute("aria-hidden", "true");
  var list = el("div", "cm-list");
  list.setAttribute("role", "tablist"); list.setAttribute("aria-orientation", "vertical");
  list.setAttribute("aria-label", wrap.getAttribute("data-pick"));
  var panelBox = el("div", "cm-panel"); panelBox.id = "cm-panel";
  panelBox.setAttribute("role", "tabpanel"); panelBox.setAttribute("tabindex", "0");
  var tabs = rows.map(function (r, i) {
    var b = el("button", "cm-ctl"), s = el("span", "", r.name); s.lang = "en";
    b.type = "button"; b.id = "cm-ctl-" + i;
    b.setAttribute("role", "tab"); b.setAttribute("aria-controls", "cm-panel");
    b.appendChild(s); b.appendChild(el("b", "", r.id));
    b.addEventListener("click", function () { select(i); });
    list.appendChild(b);
    return b;
  });
  var items = fws.map(function (f) {
    var d = el("dl", "cm-fw"), dd = el("dd");
    d.appendChild(el("dt", "", f)); d.appendChild(dd); panelBox.appendChild(d);
    return { box: d, dd: dd };
  });
  [now, svg, list, panelBox].forEach(function (n) { map.appendChild(n); });

  var current = 0, paths = [];
  function draw() {
    var o = map.getBoundingClientRect();
    if (!o.width) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    paths = [];
    var ends = items.map(function (it) { var b = it.box.getBoundingClientRect(); return { x: b.left - o.left + 4, y: it.box.firstChild.getBoundingClientRect().top - o.top + 15 }; });
    rows.forEach(function (r, i) {
      var t = tabs[i].getBoundingClientRect(), x = tabs[i].lastChild.getBoundingClientRect().right - o.left + 6, y = t.top - o.top + t.height / 2;
      r.cells.forEach(function (c, j) {
        for (var q = 0; q < c.n; q++) {
          var off = (q - (c.n - 1) / 2) * 3.4, e = ends[j], mid = (x + e.x) / 2;
          var p = document.createElementNS(NS, "path");
          p.setAttribute("d", "M" + x + " " + (y + off * 0.5) + "C" + mid + " " + (y + off) + " " + mid + " " + (e.y + off) + " " + e.x + " " + (e.y + off));
          paths.push({ el: p, i: i });
          svg.appendChild(p);
        }
      });
    });
    paint();
  }
  function paint() {
    paths.forEach(function (p) { if (p.i === current) { p.el.setAttribute("class", "on"); svg.appendChild(p.el); } else p.el.removeAttribute("class"); });
  }
  function select(n) {
    current = n;
    var total = 0, used = 0;
    tabs.forEach(function (t, i) {
      t.setAttribute("aria-selected", i === n ? "true" : "false");
      t.setAttribute("tabindex", i === n ? "0" : "-1");
    });
    rows[n].cells.forEach(function (c, j) {
      var dd = items[j].dd;
      dd.textContent = "";
      c.text.split(", ").forEach(function (ref, q) { if (q) dd.appendChild(document.createTextNode(", ")); dd.appendChild(el("span", "", ref)); });
      items[j].box.classList.toggle("is-none", !c.n);
      total += c.n; if (c.n) used++;
    });
    panelBox.setAttribute("aria-labelledby", tabs[n].id);
    nowName.textContent = rows[n].id + " " + rows[n].name;
    nowCount.textContent = wrap.getAttribute("data-count").replace("{n}", total).replace("{f}", used);
    draw();
  }
  wrap.parentNode.insertBefore(map, wrap);
  wrap.closest("section").classList.add("has-map");
  select(0);
  ieTabKeys(tabs, select);
  window.addEventListener("resize", draw);
  window.addEventListener("load", draw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
})();

/* Insights: filter by series */
(function () {
  var bar = document.querySelector(".filters");
  if (!bar) return;
  var chips = Array.prototype.slice.call(bar.querySelectorAll(".chip"));
  var cards = Array.prototype.slice.call(document.querySelectorAll(".insight[data-series]"));
  if (!chips.length || !cards.length) return;
  chips.forEach(function (chip) {
    var f = chip.getAttribute("data-filter");
    var n = f === "all" ? cards.length : cards.filter(function (c) { return c.getAttribute("data-series") === f; }).length;
    var s = document.createElement("span");
    s.className = "count";
    s.textContent = n;
    chip.appendChild(s);
    chip.addEventListener("click", function () {
      chips.forEach(function (c) { c.setAttribute("aria-pressed", c === chip ? "true" : "false"); });
      cards.forEach(function (card) { card.hidden = !(f === "all" || card.getAttribute("data-series") === f); });
    });
  });
  bar.hidden = false;
})();

/* Contact form.
   WEB3FORMS_KEY empty -> opens the visitor's email app with the message filled in.
   WEB3FORMS_KEY set   -> sends in the background through Web3Forms, which forwards
                          the message by email and does not store it.
   The access key is public by design (it only allows sending messages to this inbox). */
(function () {
  var WEB3FORMS_KEY = "2ed1af08-d757-439b-9e41-752e39e2eb71";
  var TO = "iakovosellinas01@gmail.com";
  var form = document.getElementById("contact-form");
  if (!form) return;
  var status = form.querySelector(".form-status");
  var M = form.dataset;
  var note = form.querySelector(".w3f-note");
  if (WEB3FORMS_KEY && note) note.hidden = false;
  function say(msg, ok) { status.textContent = msg; status.className = "form-status " + (ok ? "ok" : "err"); }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (form.website.value) return;                       /* bot filled the trap */
    var name = form.name.value.trim(), email = form.email.value.trim(), msg = form.message.value.trim();
    if (!name || !msg || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      say(M.msgInvalid || "Please add your name, a valid email and a message.", false); return;
    }
    var company = form.company.value.trim();
    var subject = (M.msgSubject || "Website contact: ") + name;
    if (!WEB3FORMS_KEY) {
      var body = msg + "\n\n" + name + (company ? ", " + company : "") + "\n" + email;
      window.location.href = "mailto:" + TO + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      say(M.msgMailto || "Your email app should open with the message ready to send.", true);
      return;
    }
    var btn = form.querySelector("button[type=submit]"); btn.disabled = true;
    var data = { access_key: WEB3FORMS_KEY, subject: subject, from_name: name, name: name, email: email,
                 company: company, message: msg, page: location.pathname, botcheck: "" };
    fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(data)
    })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j || !j.success) throw 0; form.reset(); say(M.msgSent || "Thank you, your message has been sent. I will reply soon.", true); })
      .catch(function () { say(M.msgError || "Something went wrong. Please try again or reach me on LinkedIn.", false); })
      .then(function () { btn.disabled = false; });
  });
})();

/* Profile photo: show the "IE" initials if profile.jpg is missing */
(function () {
  var img = document.querySelector("img.avatar");
  if (!img) return;
  function fallback() {
    img.style.display = "none";
    var f = img.nextElementSibling;
    if (f) f.style.display = "flex";
  }
  if (img.complete && img.naturalWidth === 0) fallback();
  img.addEventListener("error", fallback);
})();

/* Print: open the research details so they appear on paper */
(function () {
  var opened = [];
  window.addEventListener("beforeprint", function () {
    opened = [];
    document.querySelectorAll("details:not([open])").forEach(function (d) { d.open = true; opened.push(d); });
  });
  window.addEventListener("afterprint", function () {
    opened.forEach(function (d) { d.open = false; });
  });
})();

/* Gentle reveal of content as it scrolls into view.
   Only content below the first screen is affected, and nothing moves
   for visitors who have turned off animations. */
(function () {
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var items = document.querySelectorAll(".edge, .section h2, .inc-wall, .cm, .mode-tabs, .modes, .pillar, .ev-explorer, .path, .tl-item, .case-card, .showcase, .record, .cert, .testimonial, .insight, .contact-form, .decision");
  var obs = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.remove("reveal-wait"); obs.unobserve(en.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  var vh = window.innerHeight;
  for (var i = 0; i < items.length; i++) {
    if (items[i].getBoundingClientRect().top > vh) { items[i].classList.add("reveal", "reveal-wait"); obs.observe(items[i]); }
  }
})();
