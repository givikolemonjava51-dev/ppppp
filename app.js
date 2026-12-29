/* Padel With Giviko - shared site script
   - language routing: "/" = English, "/ka..." = Georgian (same HTML file served at both paths)
   - instant language toggle with History API (no reload), keeps canonical / title / hreflang correct
   - single-lesson price cards + multi-day package builder (no-op on pages without those elements)
*/
(function () {
  "use strict";

  var WA_NUMBER = "995599046801";
  var ORIGIN = "https://padelcoach.ge";
  var PRICES = { 1: 70, 2: 90, 3: 120, 4: 160 };
  // Paste TBC "გადახდის ბმული" (payment link) URLs here, one per fixed price. Empty = hide the card button.
  var TBC_LINKS = { 1: "", 2: "", 3: "", 4: "" };

  var state = { lang: "en", people: 1, days: 5, hoursPerDay: 1 };
  var prefersReducedMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* ---------------- routing helpers ---------------- */
  function route() {
    var p = location.pathname.replace(/\/+$/, "");
    if (p === "") p = "/";
    var isKa = p === "/ka" || p.indexOf("/ka/") === 0;
    var base = isKa ? (p.replace(/^\/ka/, "") || "/") : p; // canonical English path
    return { isKa: isKa, base: base };
  }
  function urlFor(lang, base) {
    if (lang === "ge") return ORIGIN + "/ka" + (base === "/" ? "" : base);
    return ORIGIN + base;
  }
  function pathFor(lang, base) {
    if (lang === "ge") return "/ka" + (base === "/" ? "" : base);
    return base;
  }

  /* ---------------- meta / head ---------------- */
  function metaContent(name) {
    var el = document.querySelector('meta[name="' + name + '"]');
    return el ? el.getAttribute("content") : null;
  }
  function setMeta() {
    var r = route();
    var ge = state.lang === "ge";
    var canonical = urlFor(state.lang, r.base);

    var link = document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.setAttribute("rel", "canonical");
      document.head.appendChild(link);
    }
    link.setAttribute("href", canonical);

    var og = document.querySelector('meta[property="og:url"]');
    if (og) og.setAttribute("content", canonical);
    var ogl = document.querySelector('meta[property="og:locale"]');
    if (ogl) ogl.setAttribute("content", ge ? "ka_GE" : "en_US");

    var t = ge ? metaContent("page:title-ka") : metaContent("page:title-en");
    if (t) document.title = t;
    var d = ge ? metaContent("page:desc-ka") : metaContent("page:desc-en");
    var dEl = document.querySelector('meta[name="description"]');
    if (d && dEl) dEl.setAttribute("content", d);

    document.documentElement.setAttribute("lang", ge ? "ka" : "en");
  }

  /* ---------------- internal links ---------------- */
  function localizeLinks() {
    var ge = state.lang === "ge";
    var r = route();
    var links = document.querySelectorAll("a[data-i18n-link]");
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var enPath = a.getAttribute("data-i18n-link"); // stored as English path, e.g. "/pricing" or "/"
      a.setAttribute("href", pathFor(state.lang, enPath));
      var isActive = enPath !== "/" && enPath === r.base;
      a.classList.toggle("active", isActive);
    }
  }

  /* ---------------- generic WhatsApp links ---------------- */
  function waUrl(text) {
    return "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(text);
  }
  function updateWaLinks() {
    var ge = state.lang === "ge";
    var msg = ge
      ? "გამარჯობა გივიკო! მინდა დავჯავშნო პადელის გაკვეთილი.\n\nთარიღი: \nმოთამაშეების რაოდენობა: \nსასურველი დრო: "
      : "Hi Giviko! I'd like to book a padel lesson.\n\nDate: \nNumber of players: \nPreferred time: ";
    var url = waUrl(msg);
    ["nav-wa", "hero-wa", "cta-wa", "footer-wa", "float-wa", "svc-wa", "about-wa", "pullpanel-wa"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.setAttribute("href", url);
    });
  }

  /* ---------------- services page CTAs ---------------- */
  function updateServiceWaLinks() {
    var ge = state.lang === "ge";
    var msgs = {
      "svc-gift-wa": ge
        ? "გამარჯობა გივიკო! მინდა ვიყიდო პადელის სასაჩუქრე ბარათი.\n\nთანხა / პაკეტი: \nმიმღების სახელი (სურვილისამებრ): "
        : "Hi Giviko! I'd like to buy a padel lessons gift card.\n\nAmount / package: \nRecipient name (optional): ",
      "svc-video-wa": ge
        ? "გამარჯობა გივიკო! მინდა გამოვაგზავნო ვიდეო ტექნიკის ანალიზისთვის ($45).\n\nვიდეოს ბმულს აქვე გამოგიგზავნი: "
        : "Hi Giviko! I'd like to submit a video for technique analysis ($45).\n\nI'll send the video link here: "
    };
    Object.keys(msgs).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.setAttribute("href", waUrl(msgs[id]));
    });
  }

  /* ---------------- single-lesson price cards ---------------- */
  var priceGrid = document.getElementById("price-grid");
  function renderPriceCards() {
    if (!priceGrid) return;
    var ge = state.lang === "ge";
    priceGrid.innerHTML = "";
    [1, 2, 3, 4].forEach(function (n) {
      var card = document.createElement("div");
      card.className = "price-card" + (n === 2 ? " featured" : "");
      var peopleLabel = ge ? (n === 1 ? "1 ადამიანი" : n + " ადამიანი") : (n === 1 ? "1 player" : n + " players");
      var perPerson = Math.round(PRICES[n] / n);
      var msg = ge
        ? "გამარჯობა გივიკო! მინდა დავჯავშნო პადელის გაკვეთილი.\n\nმოთამაშეების რაოდენობა: " + n + "\nფასი: $" + PRICES[n] + " (კორტი და ინვენტარი ჩათვლილია)\nთარიღი: \nსასურველი დრო: "
        : "Hi Giviko! I'd like to book a padel lesson.\n\nNumber of players: " + n + "\nPrice: $" + PRICES[n] + " total (court & equipment included)\nDate: \nPreferred time: ";
      var payLink = TBC_LINKS[n];
      card.innerHTML =
        (n === 2 ? '<div class="badge">⭐ <span class="ge">პოპულარული</span><span class="en">Most Popular</span></div>' : "") +
        '<div class="people">' + peopleLabel + "</div>" +
        '<div class="amount">$' + PRICES[n] + "</div>" +
        '<div class="per">' + (ge ? "1 საათიანი გაკვეთილი - სულ" : "per 1-hour lesson - total") +
        (n > 1 ? " ($" + perPerson + " " + (ge ? "ერთ ადამიანზე" : "per person") + ")" : "") + "</div>" +
        '<div class="actions">' +
        '<a class="book" target="_blank" rel="noopener" href="' + waUrl(msg) + '">' + (ge ? "დაჯავშნე" : "Book now") + "</a>" +
        (payLink ? '<a class="pay" target="_blank" rel="noopener" href="' + payLink + '">' + (ge ? "ბარათით გადახდა (TBC)" : "Pay by card (TBC)") + "</a>" : "") +
        "</div>";
      priceGrid.appendChild(card);
    });
    initCarouselDots(priceGrid);
  }

  /* ---------------- mobile swipe-carousel dot indicators (services + pricing) ---------------- */
  function initCarouselDots(container) {
    if (!container) return;
    var old = container.nextElementSibling;
    if (old && old.classList.contains("carousel-dots")) old.remove();
    var items = Array.prototype.filter.call(container.children, function (el) { return el.nodeType === 1; });
    if (items.length < 2) return;

    var dotsWrap = document.createElement("div");
    dotsWrap.className = "carousel-dots";
    items.forEach(function (_, i) {
      var dot = document.createElement("button");
      dot.type = "button";
      dot.className = "carousel-dot" + (i === 0 ? " active" : "");
      dot.setAttribute("aria-label", "Slide " + (i + 1));
      dot.addEventListener("click", function () {
        items[i].scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", inline: "center", block: "nearest" });
      });
      dotsWrap.appendChild(dot);
    });
    container.insertAdjacentElement("afterend", dotsWrap);

    var dots = dotsWrap.children;
    var activeIndex = 0;
    function setActive(i) {
      if (i === activeIndex) return;
      dots[activeIndex].classList.remove("active");
      dots[i].classList.add("active");
      activeIndex = i;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && entry.intersectionRatio > 0.6) {
          setActive(items.indexOf(entry.target));
        }
      });
    }, { root: container, threshold: [0.6] });
    items.forEach(function (item) { io.observe(item); });
  }

  /* ---------------- multi-day package builder ---------------- */
  var peoplePillsEl = document.getElementById("people-pills");
  var daysMinus = document.getElementById("days-minus");
  var daysPlus = document.getElementById("days-plus");
  var hasBuilder = !!(peoplePillsEl && daysMinus && daysPlus);

  function renderPeoplePills() {
    if (!peoplePillsEl) return;
    peoplePillsEl.innerHTML = "";
    [1, 2, 3, 4].forEach(function (n) {
      var b = document.createElement("button");
      b.className = "pill" + (n === state.people ? " active" : "");
      b.textContent = n + (state.lang === "ge" ? " ადამ." : (n === 1 ? " player" : " players"));
      b.addEventListener("click", function () {
        state.people = n;
        renderPeoplePills();
        updateSummary();
      });
      peoplePillsEl.appendChild(b);
    });
  }

  if (daysMinus) {
    daysMinus.addEventListener("click", function () {
      state.days = Math.max(2, state.days - 1);
      document.getElementById("days-val").firstChild.textContent = state.days;
      updateSummary();
    });
  }
  if (daysPlus) {
    daysPlus.addEventListener("click", function () {
      state.days = Math.min(21, state.days + 1);
      document.getElementById("days-val").firstChild.textContent = state.days;
      updateSummary();
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll("#hours-pills .pill"), function (p) {
    p.addEventListener("click", function () {
      Array.prototype.forEach.call(document.querySelectorAll("#hours-pills .pill"), function (x) {
        x.classList.remove("active");
      });
      p.classList.add("active");
      state.hoursPerDay = parseInt(p.dataset.hours, 10);
      updateSummary();
    });
  });

  /* ---------------- number count-up helper (used by the package price) ---------------- */
  var lastDiscounted = null;
  function animateNumber(el, from, to, duration) {
    if (prefersReducedMotion || from === to) {
      el.textContent = "$" + to;
      return;
    }
    var start = performance.now();
    function tick(now) {
      var p = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = "$" + Math.round(from + (to - from) * eased);
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = "$" + to;
    }
    requestAnimationFrame(tick);
  }
  function bump(el) {
    if (!el || prefersReducedMotion) return;
    el.classList.remove("bump");
    void el.offsetWidth; /* restart the CSS animation */
    el.classList.add("bump");
  }

  function getDiscountRate(days) {
    return days <= 3 ? 0.1 : 0.15;
  }
  function updateSummary() {
    if (!hasBuilder) return;
    var ge = state.lang === "ge";
    var rate = PRICES[state.people];
    var totalHours = state.days * state.hoursPerDay;
    var base = rate * totalHours;
    var discounted = Math.round(base * (1 - getDiscountRate(state.days)));
    var savings = base - discounted;

    document.getElementById("sum-people").innerHTML =
      state.people + " " + (ge ? "ადამიანი" : state.people === 1 ? "player" : "players");
    document.getElementById("sum-hours").textContent = totalHours + "h";
    document.getElementById("price-strike").textContent = "$" + base;
    var priceChanged = lastDiscounted !== null && lastDiscounted !== discounted;
    animateNumber(document.getElementById("price-final"), lastDiscounted === null ? discounted : lastDiscounted, discounted, 450);
    lastDiscounted = discounted;
    document.getElementById("save-amount").innerHTML =
      (ge ? '<span class="ge">დაზოგე</span>' : '<span class="en">You save</span>') + " $" + savings;
    if (priceChanged) bump(document.querySelector(".save-badge"));

    var msg = ge
      ? "გამარჯობა გივიკო! მინდა დავჯავშნო პაკეტი.\n\nმოთამაშეების რაოდენობა: " + state.people + "\nდღეების რაოდენობა: " + state.days + "\nსაათი დღეში: " + state.hoursPerDay + "\nჯამური ფასი: $" + discounted + " (კორტი და ინვენტარი ჩათვლილია)\nსასურველი დაწყების თარიღი: "
      : "Hi Giviko! I'd like to book a package.\n\nNumber of players: " + state.people + "\nNumber of days: " + state.days + "\nHours per day: " + state.hoursPerDay + "\nTotal price: $" + discounted + " (court & equipment included)\nPreferred start date: ";
    document.getElementById("builder-wa").setAttribute("href", waUrl(msg));
  }

  /* ---------------- language switch ---------------- */
  function applyLang(l, push) {
    state.lang = l;
    document.body.classList.toggle("lang-en", l === "en");
    Array.prototype.forEach.call(document.querySelectorAll(".lang-toggle button"), function (b) {
      b.classList.toggle("active", b.dataset.lang === l);
    });
    if (push) {
      var r = route();
      history.pushState({ lang: l }, "", pathFor(l, r.base) || "/");
    }
    setMeta();
    localizeLinks();
    updateWaLinks();
    updateServiceWaLinks();
    renderPriceCards();
    renderPeoplePills();
    updateSummary();
  }

  Array.prototype.forEach.call(document.querySelectorAll(".lang-toggle button"), function (b) {
    b.addEventListener("click", function () {
      applyLang(b.dataset.lang, true);
    });
  });
  window.addEventListener("popstate", function () {
    applyLang(route().isKa ? "ge" : "en", false);
  });

  /* ---------------- hero court-line draw-in (plays once on load) ---------------- */
  var heroCourt = document.querySelector(".hero .court-lines");
  if (heroCourt) {
    setTimeout(function () { heroCourt.classList.add("drawn"); }, 250);
  }

  /* ---------------- hero mouse-parallax on the background court lines ---------------- */
  var heroEl = document.querySelector(".hero");
  if (heroEl && heroCourt && !prefersReducedMotion) {
    var parallaxTicking = false;
    var parallaxX = 0, parallaxY = 0;
    var MAX_PARALLAX = 14; /* px */
    function applyParallax() {
      heroCourt.style.setProperty("--px", parallaxX.toFixed(1) + "px");
      heroCourt.style.setProperty("--py", parallaxY.toFixed(1) + "px");
      parallaxTicking = false;
    }
    heroEl.addEventListener("mousemove", function (e) {
      var rect = heroEl.getBoundingClientRect();
      parallaxX = ((e.clientX - rect.left) / rect.width - 0.5) * MAX_PARALLAX;
      parallaxY = ((e.clientY - rect.top) / rect.height - 0.5) * MAX_PARALLAX;
      if (!parallaxTicking) { requestAnimationFrame(applyParallax); parallaxTicking = true; }
    });
    heroEl.addEventListener("mouseleave", function () {
      parallaxX = 0; parallaxY = 0;
      requestAnimationFrame(applyParallax);
    });
  }

  /* ---------------- hero custom cursor: spring-follow ball with fading trail ---------------- */
  var canHover = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  if (heroEl && canHover && !prefersReducedMotion) {
    var TRAIL_COUNT = 5;
    var heroCursor = document.createElement("div");
    heroCursor.className = "hero-cursor";
    document.body.appendChild(heroCursor);

    var cursorTrail = [];
    for (var ti = 0; ti < TRAIL_COUNT; ti++) {
      var trailDot = document.createElement("div");
      trailDot.className = "hero-cursor-trail";
      var dotSize = 11 - ti * 1.6;
      trailDot.style.width = dotSize + "px";
      trailDot.style.height = dotSize + "px";
      document.body.appendChild(trailDot);
      cursorTrail.push({ el: trailDot, x: 0, y: 0, baseOpacity: 0.45 - ti * 0.07 });
    }

    var cursorMouseX = 0, cursorMouseY = 0, cursorCurX = 0, cursorCurY = 0;
    var cursorActive = false;
    var cursorRafId = null;

    function cursorLoop() {
      cursorCurX += (cursorMouseX - cursorCurX) * 0.2;
      cursorCurY += (cursorMouseY - cursorCurY) * 0.2;
      heroCursor.style.transform = "translate(" + cursorCurX + "px," + cursorCurY + "px) translate(-50%,-50%)";

      var prevX = cursorCurX, prevY = cursorCurY;
      cursorTrail.forEach(function (t) {
        t.x += (prevX - t.x) * 0.28;
        t.y += (prevY - t.y) * 0.28;
        t.el.style.transform = "translate(" + t.x + "px," + t.y + "px) translate(-50%,-50%)";
        prevX = t.x; prevY = t.y;
      });
      if (cursorActive) cursorRafId = requestAnimationFrame(cursorLoop);
    }

    heroEl.addEventListener("mouseenter", function (e) {
      cursorMouseX = cursorCurX = e.clientX;
      cursorMouseY = cursorCurY = e.clientY;
      cursorTrail.forEach(function (t) {
        t.x = cursorMouseX; t.y = cursorMouseY; t.el.style.opacity = t.baseOpacity;
      });
      heroCursor.classList.add("active");
      if (!cursorActive) { cursorActive = true; cursorLoop(); }
    });
    heroEl.addEventListener("mousemove", function (e) {
      cursorMouseX = e.clientX;
      cursorMouseY = e.clientY;
    });
    heroEl.addEventListener("mouseleave", function () {
      heroCursor.classList.remove("active");
      cursorTrail.forEach(function (t) { t.el.style.opacity = "0"; });
      cursorActive = false;
      if (cursorRafId) cancelAnimationFrame(cursorRafId);
    });
  }

  /* ---------------- interactive physics ball: touch drag/flick + device-tilt gravity ---------------- */
  if (heroEl && "ontouchstart" in window && !prefersReducedMotion) {
    /* Take over from the decorative SVG ball - a plain overlay div is far
       simpler to do real screen-pixel physics on than fighting the SVG's
       own rotated/scaled transform space. */
    Array.prototype.forEach.call(document.querySelectorAll(".court-ball animateMotion"), function (anim) {
      anim.setAttribute("repeatCount", "0");
      if (typeof anim.endElement === "function") anim.endElement();
    });
    var svgBall = document.querySelector(".court-ball");
    if (svgBall) svgBall.style.opacity = "0";

    var physicsBall = document.createElement("div");
    physicsBall.className = "hero-ball";
    heroEl.appendChild(physicsBall);

    var BALL_R = 13;
    var ballBounds = { left: 0, top: 0, right: 0, bottom: 0 };
    function updateBallBounds() {
      var r = heroEl.getBoundingClientRect();
      ballBounds.left = 0;
      ballBounds.top = 0;
      ballBounds.right = Math.max(0, r.width - BALL_R * 2);
      ballBounds.bottom = Math.max(0, r.height - BALL_R * 2);
    }
    updateBallBounds();
    window.addEventListener("resize", updateBallBounds);

    var bx = 60, by = 40;
    var bvx = 70, bvy = 0;
    var bgx = 0, bgy = 480; /* px/s^2 - default gravity: straight down */
    var ballDragging = false;
    var lastTouchPoint = null, lastTouchTime = 0;
    var flickSamples = [];

    function placeBall() {
      physicsBall.style.transform = "translate(" + bx + "px," + by + "px)";
    }
    placeBall();

    function ballLocalPoint(touch) {
      var r = heroEl.getBoundingClientRect();
      return { x: touch.clientX - r.left - BALL_R, y: touch.clientY - r.top - BALL_R };
    }

    function stepBall(dt) {
      if (ballDragging) return;
      bvx += bgx * dt; bvy += bgy * dt;
      bvx *= 0.995; bvy *= 0.995; /* light air drag */
      bx += bvx * dt; by += bvy * dt;
      if (bx < ballBounds.left) { bx = ballBounds.left; bvx = -bvx * 0.6; }
      if (bx > ballBounds.right) { bx = ballBounds.right; bvx = -bvx * 0.6; }
      if (by < ballBounds.top) { by = ballBounds.top; bvy = -bvy * 0.6; }
      if (by > ballBounds.bottom) { by = ballBounds.bottom; bvy = -bvy * 0.55; }
      placeBall();
    }
    var ballLastFrame = null;
    function ballLoop(now) {
      if (ballLastFrame != null) stepBall(Math.min(0.032, (now - ballLastFrame) / 1000));
      ballLastFrame = now;
      requestAnimationFrame(ballLoop);
    }
    requestAnimationFrame(ballLoop);

    function onTilt(e) {
      if (e.gamma === null || e.beta === null) return;
      var gamma = Math.max(-45, Math.min(45, e.gamma)); /* left/right tilt */
      var beta = Math.max(-45, Math.min(45, e.beta - 45)); /* front/back, offset for a natural hold angle */
      bgx = (gamma / 45) * 480;
      bgy = 300 + (beta / 45) * 300;
    }

    heroEl.addEventListener("touchstart", function (e) {
      var t = e.touches[0];
      var p = ballLocalPoint(t);
      var dx = p.x - bx, dy = p.y - by;
      if (Math.sqrt(dx * dx + dy * dy) > 40) return; /* only grab near the ball */
      ballDragging = true;
      lastTouchPoint = p; lastTouchTime = performance.now();
      flickSamples = [];
      e.preventDefault();

      /* iOS 13+ gates DeviceOrientationEvent behind a permission prompt that
         must be requested from within a user gesture - piggyback on the
         first grab so there's no separate "enable tilt" button needed. */
      if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
        DeviceOrientationEvent.requestPermission().then(function (state) {
          if (state === "granted") window.addEventListener("deviceorientation", onTilt);
        }).catch(function () {});
      }
    }, { passive: false });

    heroEl.addEventListener("touchmove", function (e) {
      if (!ballDragging) return;
      e.preventDefault();
      var t = e.touches[0];
      var p = ballLocalPoint(t);
      var now = performance.now();
      var dt = Math.max(1, now - lastTouchTime);
      flickSamples.push({ vx: (p.x - lastTouchPoint.x) / dt * 1000, vy: (p.y - lastTouchPoint.y) / dt * 1000 });
      if (flickSamples.length > 5) flickSamples.shift();
      bx = Math.max(ballBounds.left, Math.min(ballBounds.right, p.x));
      by = Math.max(ballBounds.top, Math.min(ballBounds.bottom, p.y));
      lastTouchPoint = p; lastTouchTime = now;
      placeBall();
    }, { passive: false });

    heroEl.addEventListener("touchend", function () {
      if (!ballDragging) return;
      ballDragging = false;
      if (flickSamples.length) {
        var sum = flickSamples.reduce(function (a, s) { return { vx: a.vx + s.vx, vy: a.vy + s.vy }; }, { vx: 0, vy: 0 });
        bvx = sum.vx / flickSamples.length;
        bvy = sum.vy / flickSamples.length;
      } else {
        bvx = 0; bvy = 0;
      }
    });

    /* Android and other browsers fire deviceorientation without a
       permission gate. */
    if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission !== "function") {
      window.addEventListener("deviceorientation", onTilt);
    }
  }

  /* ---------------- nav shrink on scroll ---------------- */
  var navEl = document.querySelector("header.nav");
  if (navEl) {
    var scrollTicking = false;
    function updateOnScroll() {
      navEl.classList.toggle("scrolled", window.scrollY > 24);
      scrollTicking = false;
    }
    window.addEventListener("scroll", function () {
      if (!scrollTicking) { requestAnimationFrame(updateOnScroll); scrollTicking = true; }
    }, { passive: true });
    updateOnScroll();
  }

  /* ---------------- FAQ smooth accordion ---------------- */
  if (!prefersReducedMotion) {
    Array.prototype.forEach.call(document.querySelectorAll(".faq-item"), function (details) {
      var summary = details.querySelector("summary");
      if (!summary) return;
      var anim = null;
      summary.addEventListener("click", function (e) {
        e.preventDefault();
        if (anim) anim.cancel();
        var paddingV = 36; /* .faq-item{padding:18px 22px} - top+bottom */
        var closedHeight = summary.getBoundingClientRect().height + paddingV;
        if (details.open) {
          var startHeight = details.getBoundingClientRect().height;
          details.style.overflow = "hidden";
          anim = details.animate(
            { height: [startHeight + "px", closedHeight + "px"] },
            { duration: 240, easing: "ease" }
          );
          anim.onfinish = function () {
            details.open = false;
            details.style.height = "";
            details.style.overflow = "";
          };
        } else {
          details.style.overflow = "hidden";
          details.style.height = closedHeight + "px";
          details.open = true;
          var endHeight = details.scrollHeight;
          anim = details.animate(
            { height: [closedHeight + "px", endHeight + "px"] },
            { duration: 260, easing: "ease" }
          );
          anim.onfinish = function () {
            details.style.height = "";
            details.style.overflow = "";
          };
        }
      });
    });
  }

  /* ---------------- pull-to-reveal quick-book panel (mobile, top-of-page pull gesture) ---------------- */
  var pullPanel = document.getElementById("pull-panel");
  if (pullPanel && "ontouchstart" in window && !prefersReducedMotion) {
    var PULL_THRESHOLD = 70;
    var PULL_MAX = 150;
    var pullStartY = null;
    var pullActive = false;
    var pullOpen = false;

    document.addEventListener("touchstart", function (e) {
      if (window.scrollY > 0 || pullOpen) { pullStartY = null; return; }
      pullStartY = e.touches[0].clientY;
      pullActive = true;
      pullPanel.classList.add("dragging");
    }, { passive: true });

    document.addEventListener("touchmove", function (e) {
      if (!pullActive || pullStartY === null) return;
      var deltaY = e.touches[0].clientY - pullStartY;
      pullPanel.style.height = (deltaY <= 0 ? 0 : Math.min(PULL_MAX, deltaY * 0.5)) + "px";
    }, { passive: true });

    document.addEventListener("touchend", function () {
      if (!pullActive) return;
      pullActive = false;
      pullPanel.classList.remove("dragging");
      var currentHeight = parseFloat(pullPanel.style.height) || 0;
      pullPanel.style.height = "";
      if (currentHeight > PULL_THRESHOLD) {
        pullOpen = true;
        pullPanel.classList.add("open");
      } else {
        pullPanel.classList.remove("open");
      }
      pullStartY = null;
    });

    var pullClose = document.getElementById("pull-close");
    if (pullClose) {
      pullClose.addEventListener("click", function () {
        pullOpen = false;
        pullPanel.classList.remove("open");
      });
    }
  }

  /* ---------------- confetti burst when booking a package ---------------- */
  function confettiBurst(x, y) {
    var colors = ["#D9A441", "#1F4B3A", "#F7F6EF", "#B3873A"];
    for (var i = 0; i < 18; i++) {
      var piece = document.createElement("div");
      piece.className = "confetti-piece";
      var angle = Math.random() * Math.PI * 2;
      var distance = 60 + Math.random() * 70;
      var dx = Math.cos(angle) * distance;
      var dy = Math.sin(angle) * distance - 30; /* bias upward */
      var rot = (Math.random() - 0.5) * 480;
      var size = 6 + Math.random() * 5;
      piece.style.position = "fixed";
      piece.style.left = x + "px";
      piece.style.top = y + "px";
      piece.style.width = size + "px";
      piece.style.height = size + "px";
      piece.style.background = colors[i % colors.length];
      piece.style.borderRadius = Math.random() > 0.5 ? "50%" : "2px";
      piece.style.pointerEvents = "none";
      piece.style.zIndex = "9999";
      piece.style.willChange = "transform, opacity";
      document.body.appendChild(piece);
      (function (el) {
        var anim = el.animate(
          [
            { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
            { transform: "translate(" + dx + "px," + dy + "px) rotate(" + rot + "deg)", opacity: 0 }
          ],
          { duration: 700 + Math.random() * 300, easing: "cubic-bezier(.2,.7,.3,1)" }
        );
        anim.onfinish = function () { el.remove(); };
      })(piece);
    }
  }
  var builderWaBtn = document.getElementById("builder-wa");
  if (builderWaBtn && !prefersReducedMotion) {
    builderWaBtn.addEventListener("click", function () {
      var rect = builderWaBtn.getBoundingClientRect();
      confettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
    });
  }

  /* ---------------- reduced motion ---------------- */
  if (prefersReducedMotion) {
    Array.prototype.forEach.call(document.querySelectorAll(".court-ball animateMotion"), function (anim) {
      anim.setAttribute("repeatCount", "0");
      if (typeof anim.endElement === "function") anim.endElement();
    });
  }

  /* ---------------- scroll reveal ---------------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    Array.prototype.forEach.call(document.querySelectorAll("[data-reveal]"), function (el) {
      io.observe(el);
    });
  }

  /* ---------------- init ---------------- */
  applyLang(route().isKa ? "ge" : "en", false);
  initCarouselDots(document.querySelector(".svc-list"));
})();
