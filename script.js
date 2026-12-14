/* ============================================================================
   WARWICK ALTERNATIVE INVESTMENT SOCIETY  |  script.js
   ============================================================================
   The interactive parts of the site. Every page loads this one file, and each
   part below only switches on if its page has the matching box:

     1. Events calendar and upcoming list   (events.html)
     2. Photo carousel                      (people.html)
     3. Profile cards                       (people.html)
     4. Substack feed                       (newsletter.html)
     5. Research library                    (newsletter.html)
     6. A sentence that lights up           (events.html)
     7. The moving chart                    (index.html)
     8. Scroll animations                   (every page)
     9. The menu button on phones           (every page)
    10. The vault of safe-deposit boxes     (about.html)

   You shouldn't need to edit this file. The CONTENT (events, people, photos,
   articles) lives in the files in the data folder, which explain themselves.
   ============================================================================ */

(function () {
  "use strict";

  /* ---------- Small helpers used by every part ---------- */

  // Makes text safe to put on the page (stops stray < or & breaking things).
  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  // Turns "2027-01-20" into a date (in UK local time, not UTC).
  function parseDate(text) {
    var parts = String(text || "").split("-").map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function dayKey(d) {
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }

  var MONTHS = ["January", "February", "March", "April", "May", "June", "July",
                "August", "September", "October", "November", "December"];
  var DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  function longDate(d) {
    return DAYS[(d.getDay() + 6) % 7] + " " + d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }

  function timeRange(ev) {
    if (ev.start && ev.end) return ev.start + "–" + ev.end;
    return ev.start || "Time to be announced";
  }

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;


  /* ==========================================================================
     1. EVENTS CALENDAR AND UPCOMING LIST
     ========================================================================== */
  function initEvents() {
    var cal = document.getElementById("calendar");
    var upcoming = document.getElementById("upcoming-list");
    if (!cal && !upcoming) return;

    var events = (window.WAIS_EVENTS || [])
      .map(function (ev) { return Object.assign({}, ev, { day: parseDate(ev.date) }); })
      .filter(function (ev) { return ev.day; })
      .sort(function (a, b) {        // by date, then time; events with no time go last
        return a.day - b.day || String(a.start || "99").localeCompare(String(b.start || "99"));
      });

    var byDay = {};
    events.forEach(function (ev) {
      (byDay[dayKey(ev.day)] = byDay[dayKey(ev.day)] || []).push(ev);
    });

    var today = new Date();
    today.setHours(0, 0, 0, 0);

    function eventCard(ev) {
      return '<article class="event">' +
        '<div class="event-date"><span class="event-day">' + ev.day.getDate() + '</span>' +
        '<span class="event-month">' + MONTHS[ev.day.getMonth()].slice(0, 3) + '</span></div>' +
        '<div class="event-info"><div class="event-name">' +
          (ev.type ? '<p class="event-tag">' + esc(ev.type) + '</p>' : '') +
          '<h3 class="event-title">' + esc(ev.title) + '</h3></div><div class="event-more">' +
          '<p class="event-when">' + esc(longDate(ev.day)) + ' · ' + esc(timeRange(ev)) + '</p>' +
          (ev.location ? '<p class="event-location">' + esc(ev.location) + '</p>' : '') +
          (ev.description ? '<p class="event-description">' + esc(ev.description) + '</p>' : '') +
          (ev.link ? '<a class="pillar-link" href="' + esc(ev.link) + '" target="_blank" rel="noopener">Sign up <span aria-hidden="true">&nearr;</span></a>' : '') +
        '</div></div></article>';
    }

    // ---- The upcoming list ----
    if (upcoming) {
      var future = events.filter(function (ev) { return ev.day >= today; });
      upcoming.innerHTML = future.length
        ? future.map(eventCard).join("")
        : '<p class="empty-note">No events are scheduled just yet. Dates will appear here as soon as they are confirmed.</p>';
    }

    if (!cal) return;

    // ---- The calendar ----
    var shown = new Date(today.getFullYear(), today.getMonth(), 1);
    var selected = null;
    var details = document.getElementById("calendar-details");

    // "move" is "prev" or "next" when the month changes, so the days slide that way.
    function render(move) {
      var year = shown.getFullYear(), month = shown.getMonth();
      var first = new Date(year, month, 1);
      var offset = (first.getDay() + 6) % 7;           // weeks start on Monday
      var daysInMonth = new Date(year, month + 1, 0).getDate();
      var cells = Math.ceil((offset + daysInMonth) / 7) * 7;

      var html = '<div class="cal-head">' +
        '<h2 class="cal-title" aria-live="polite">' + MONTHS[month] + ' ' + year + '</h2>' +
        '<div class="cal-controls">' +
          '<button type="button" class="cal-btn" data-cal="prev" aria-label="Previous month">&larr;</button>' +
          '<button type="button" class="cal-btn cal-today" data-cal="today">Today</button>' +
          '<button type="button" class="cal-btn" data-cal="next" aria-label="Next month">&rarr;</button>' +
        '</div></div>' +
        '<div class="cal-grid"' + (move ? ' data-move="' + move + '"' : '') + '>' +
        DAYS.map(function (d) { return '<div class="cal-dow" aria-hidden="true"><span>' + d.slice(0, 3) + '</span></div>'; }).join("");

      for (var i = 0; i < cells; i++) {
        var date = new Date(year, month, i - offset + 1);
        var inMonth = date.getMonth() === month;
        var list = inMonth ? (byDay[dayKey(date)] || []) : [];
        var classes = "cal-day" + (inMonth ? "" : " is-outside") +
          (sameDay(date, today) ? " is-today" : "") +
          (date < today ? " is-past" : "") +
          (list.length ? " has-events" : "") +
          (selected && sameDay(date, selected) ? " is-selected" : "");

        if (!inMonth) { html += '<div class="' + classes + '" aria-hidden="true"></div>'; continue; }

        var label = longDate(date) + (list.length ? ", " + list.length + (list.length === 1 ? " event" : " events") : "");
        html += '<button type="button" class="' + classes + '" data-day="' + date.getDate() + '" aria-label="' + esc(label) + '"' +
          ' aria-pressed="' + (selected && sameDay(date, selected) ? "true" : "false") + '"' +
          (sameDay(date, today) ? ' aria-current="date"' : '') + '>' +
          '<span class="cal-num">' + date.getDate() + '</span>' +
          list.slice(0, 2).map(function (ev) { return '<span class="cal-event">' + esc(ev.title) + '</span>'; }).join("") +
          (list.length > 2 ? '<span class="cal-more">+' + (list.length - 2) + ' more</span>' : '') +
          (list.length ? '<span class="cal-dot" aria-hidden="true"></span>' : '') +
          '</button>';
      }
      cal.innerHTML = html + '</div>';
      renderDetails();
    }

    function renderDetails() {
      if (!details) return;
      if (!selected) {
        var monthHas = events.some(function (ev) {
          return ev.day.getFullYear() === shown.getFullYear() && ev.day.getMonth() === shown.getMonth();
        });
        details.innerHTML = '<p class="empty-note">' + (monthHas
          ? 'Select a highlighted day to see what’s on.'
          : 'Nothing in the calendar this month yet. Use the arrows to look ahead.') + '</p>';
        return;
      }
      var list = byDay[dayKey(selected)] || [];
      details.innerHTML = '<h3 class="cal-details-title">' + esc(longDate(selected)) + '</h3>' +
        (list.length ? list.map(eventCard).join("") : '<p class="empty-note">No events on this day.</p>');
    }

    cal.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      var action = btn.getAttribute("data-cal");
      if (action === "prev") shown = new Date(shown.getFullYear(), shown.getMonth() - 1, 1);
      if (action === "next") shown = new Date(shown.getFullYear(), shown.getMonth() + 1, 1);
      if (action === "today") { shown = new Date(today.getFullYear(), today.getMonth(), 1); selected = today; }
      if (action) {
        if (action !== "today") selected = null;
        render(action === "today" ? "" : action);
        cal.querySelector('[data-cal="' + action + '"]').focus();   // keep the keyboard's place
        return;
      }
      var day = btn.getAttribute("data-day");
      if (day) {
        selected = new Date(shown.getFullYear(), shown.getMonth(), Number(day));
        render();
        var again = cal.querySelector('[data-day="' + day + '"]');
        if (again) again.focus();
      }
    });

    render();
  }


  /* ==========================================================================
     2. PHOTO CAROUSEL
     Moves on by itself every few seconds. Pauses while the mouse is over it,
     while it has keyboard focus, when the tab is hidden, or when the visitor
     presses pause. It never moves by itself for people who have asked their
     device to reduce motion.
     ========================================================================== */
  function initCarousel() {
    var root = document.getElementById("carousel");
    if (!root) return;

    var DELAY = 5000;   // milliseconds between slides
    var photos = (window.WAIS_PHOTOS || []).filter(function (p) { return p && p.src; });
    var placeholder = !photos.length;
    if (placeholder) {
      photos = [
        { caption: "Official photos coming soon" },
        { caption: "Meet the founding committee" },
        { caption: "Events, speakers and insight days" }
      ];
    }

    root.innerHTML =
      '<div class="carousel-viewport">' +
        '<div class="carousel-track">' +
        photos.map(function (p, i) {
          return '<figure class="carousel-slide" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' of ' + photos.length + '">' +
            (placeholder
              ? '<div class="carousel-placeholder"><img src="images/logo.png" alt=""></div>'
              : '<img src="' + esc(p.src) + '" alt="' + esc(p.alt || "") + '"' + (i ? ' loading="lazy"' : '') + '>') +
            (p.caption ? '<figcaption class="carousel-caption">' + esc(p.caption) + '</figcaption>' : '') +
            '</figure>';
        }).join("") +
        '</div>' +
      '</div>' +
      '<div class="carousel-controls">' +
        '<button type="button" class="cal-btn" data-car="prev" aria-label="Previous photo">&larr;</button>' +
        '<div class="carousel-dots">' +
          photos.map(function (_, i) {
            return '<button type="button" class="carousel-dot" data-car-go="' + i + '" aria-label="Show photo ' + (i + 1) + '"></button>';
          }).join("") +
        '</div>' +
        '<button type="button" class="cal-btn" data-car="next" aria-label="Next photo">&rarr;</button>' +
        '<button type="button" class="cal-btn carousel-pause" data-car="pause"></button>' +
      '</div>';

    var track = root.querySelector(".carousel-track");
    var slides = root.querySelectorAll(".carousel-slide");
    var dots = root.querySelectorAll(".carousel-dot");
    var pauseBtn = root.querySelector(".carousel-pause");
    var index = 0, timer = null, userPaused = reduceMotion, hovering = false;

    function go(i) {
      index = (i + slides.length) % slides.length;
      track.style.transform = "translateX(-" + (index * 100) + "%)";
      slides.forEach(function (s, n) { s.setAttribute("aria-hidden", n === index ? "false" : "true"); });
      dots.forEach(function (d, n) { d.setAttribute("aria-current", n === index ? "true" : "false"); });
    }

    function schedule() {
      clearInterval(timer);
      timer = null;
      if (!userPaused && !hovering && !document.hidden && slides.length > 1) {
        timer = setInterval(function () { go(index + 1); }, DELAY);
      }
      pauseBtn.textContent = userPaused ? "Play" : "Pause";
      pauseBtn.setAttribute("aria-label", userPaused ? "Start the slideshow" : "Pause the slideshow");
    }

    root.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      var action = btn.getAttribute("data-car");
      var to = btn.getAttribute("data-car-go");
      if (action === "prev") go(index - 1);
      if (action === "next") go(index + 1);
      if (action === "pause") userPaused = !userPaused;
      if (to !== null) go(Number(to));
      schedule();
    });

    root.addEventListener("mouseenter", function () { hovering = true; schedule(); });
    root.addEventListener("mouseleave", function () { hovering = false; schedule(); });
    root.addEventListener("focusin", function () { hovering = true; schedule(); });
    root.addEventListener("focusout", function () { hovering = false; schedule(); });
    document.addEventListener("visibilitychange", schedule);

    // Swipe left or right on a phone.
    var startX = null;
    root.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
    root.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) { go(index + (dx < 0 ? 1 : -1)); schedule(); }
      startX = null;
    });

    go(0);
    schedule();
  }


  /* ==========================================================================
     3. PROFILE CARDS
     ========================================================================== */
  function initProfiles() {
    var root = document.getElementById("profiles");
    if (!root) return;

    function initials(name) {
      return name.split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join("").toUpperCase();
    }

    function card(p) {
      var name = (p.name || "").trim();
      var avatar = p.photo
        ? '<img class="profile-photo" src="' + esc(p.photo) + '" alt="' + esc(name || p.role) + '" loading="lazy">'
        : '<div class="profile-photo profile-initials" aria-hidden="true">' + (name ? esc(initials(name)) : "?") + '</div>';
      var links = "";
      if (p.linkedin) links += '<a class="profile-link" href="' + esc(p.linkedin) + '" target="_blank" rel="noopener">LinkedIn <span aria-hidden="true">&nearr;</span></a>';
      if (p.email) links += '<a class="profile-link" href="mailto:' + esc(p.email) + '">Email</a>';

      return '<article class="profile-card' + (name ? '' : ' is-pending') + '">' +
        avatar +
        '<p class="profile-role">' + esc(p.role) + '</p>' +
        '<h3 class="profile-name">' + (name ? esc(name) : 'Coming soon') + '</h3>' +
        (p.course ? '<p class="profile-course">' + esc(p.course) + '</p>' : '') +
        (p.bio ? '<p class="profile-bio">' + esc(p.bio) + '</p>' : '') +
        (links ? '<div class="profile-links">' + links + '</div>' : '') +
        '</article>';
    }

    // Group the cards by team, keeping the order teams first appear in.
    var teams = [], byTeam = {};
    (window.WAIS_PEOPLE || []).forEach(function (p) {
      var team = (p.team || "The committee").trim();
      if (!byTeam[team]) { byTeam[team] = []; teams.push(team); }
      byTeam[team].push(p);
    });

    root.innerHTML = teams.map(function (team) {
      return '<section class="profile-team">' +
        '<h2 class="about-subtitle">' + esc(team) + '</h2>' +
        '<div class="profile-grid">' + byTeam[team].map(card).join("") + '</div>' +
        '</section>';
    }).join("");
  }


  /* ==========================================================================
     4. SUBSTACK FEED
     Substack doesn't let other websites read its posts directly, so the feed
     is fetched through rss2json.com, a free service that passes it on.
     ========================================================================== */
  function initSubstack() {
    var root = document.getElementById("substack-feed");
    if (!root) return;

    var url = String(window.WAIS_SUBSTACK_URL || "").trim().replace(/\/+$/, "");
    var profile = document.getElementById("substack-link");

    if (!url) {
      root.innerHTML = '<p class="empty-note">Our Substack is on its way. Posts will appear here automatically once it launches.</p>';
      return;
    }
    if (profile) { profile.href = url; profile.hidden = false; }

    root.innerHTML = '<p class="empty-note">Loading the latest posts…</p>';

    function plain(html) {
      var doc = new DOMParser().parseFromString(html || "", "text/html");
      var text = (doc.body.textContent || "").replace(/\s+/g, " ").trim();
      return text.length > 160 ? text.slice(0, 157).replace(/\s+\S*$/, "") + "…" : text;
    }

    fetch("https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent(url + "/feed"))
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var items = (data && data.status === "ok" && data.items) || [];
        if (!items.length) throw new Error("no posts");
        root.innerHTML = '<div class="feed-grid">' + items.slice(0, 6).map(function (item) {
          var when = item.pubDate ? new Date(item.pubDate.replace(" ", "T")) : null;
          var thumb = item.thumbnail || (item.enclosure && item.enclosure.link) || "";
          return '<a class="feed-card" href="' + esc(item.link) + '" target="_blank" rel="noopener">' +
            (thumb ? '<img class="feed-thumb" src="' + esc(thumb) + '" alt="" loading="lazy">' : '') +
            '<span class="feed-body">' +
              (when && !isNaN(when) ? '<span class="feed-date">' + when.getDate() + ' ' + MONTHS[when.getMonth()] + ' ' + when.getFullYear() + '</span>' : '') +
              '<span class="feed-title">' + esc(item.title) + '</span>' +
              '<span class="feed-snippet">' + esc(plain(item.description)) + '</span>' +
            '</span></a>';
        }).join("") + '</div>';
      })
      .catch(function () {
        root.innerHTML = '<p class="empty-note">We couldn’t load the latest posts just now. <a class="text-link" href="' + esc(url) + '" target="_blank" rel="noopener">Read them on Substack</a>.</p>';
      });
  }


  /* ==========================================================================
     5. RESEARCH LIBRARY
     ========================================================================== */
  function initLibrary() {
    var root = document.getElementById("library");
    if (!root) return;

    var articles = (window.WAIS_ARTICLES || [])
      .filter(function (a) { return a && a.title; })
      .map(function (a) { return Object.assign({}, a, { day: parseDate(a.date) }); })
      .sort(function (a, b) { return (b.day || 0) - (a.day || 0); });

    if (!articles.length) {
      root.innerHTML = '<p class="empty-note">The first articles from our research analysts are on their way. They’ll be listed here, searchable by topic and author.</p>';
      return;
    }

    var topics = [];
    articles.forEach(function (a) { if (a.topic && topics.indexOf(a.topic) === -1) topics.push(a.topic); });
    topics.sort();

    root.innerHTML =
      '<div class="library-tools">' +
        '<label class="library-search"><span class="visually-hidden">Search articles</span>' +
          '<input type="search" placeholder="Search by title, author or topic" autocomplete="off"></label>' +
        '<div class="library-topics" role="group" aria-label="Filter by topic">' +
          '<button type="button" class="glossary-chip" data-topic="" aria-pressed="true">All</button>' +
          topics.map(function (t) { return '<button type="button" class="glossary-chip" data-topic="' + esc(t) + '" aria-pressed="false">' + esc(t) + '</button>'; }).join("") +
        '</div>' +
      '</div>' +
      '<p class="library-count" aria-live="polite"></p>' +
      '<div class="library-list"></div>';

    var input = root.querySelector("input");
    var list = root.querySelector(".library-list");
    var count = root.querySelector(".library-count");
    var topic = "";

    function render() {
      var q = input.value.trim().toLowerCase();
      var shown = articles.filter(function (a) {
        if (topic && a.topic !== topic) return false;
        if (!q) return true;
        return [a.title, a.author, a.topic, a.summary].join(" ").toLowerCase().indexOf(q) !== -1;
      });
      count.textContent = "Showing " + shown.length + " of " + articles.length + (articles.length === 1 ? " article" : " articles");
      list.innerHTML = shown.length ? shown.map(function (a) {
        return '<article class="library-item">' +
          '<div class="library-meta">' +
            (a.topic ? '<span class="event-tag">' + esc(a.topic) + '</span>' : '') +
            (a.day ? '<span class="library-date">' + a.day.getDate() + ' ' + MONTHS[a.day.getMonth()] + ' ' + a.day.getFullYear() + '</span>' : '') +
          '</div>' +
          '<h3 class="library-title">' + esc(a.title) + '</h3>' +
          (a.author ? '<p class="library-author">By ' + esc(a.author) + '</p>' : '') +
          (a.summary ? '<p class="library-summary">' + esc(a.summary) + '</p>' : '') +
          (a.file ? '<a class="button button-outline library-read" href="' + esc(a.file) + '" target="_blank" rel="noopener">Read the PDF <span aria-hidden="true">&nearr;</span></a>' : '') +
          '</article>';
      }).join("") : '<p class="empty-note">No articles match that search.</p>';
    }

    input.addEventListener("input", render);
    root.querySelector(".library-topics").addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      topic = btn.getAttribute("data-topic");
      root.querySelectorAll(".library-topics button").forEach(function (b) {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      render();
    });
    render();
  }


  /* ==========================================================================
     6. A SENTENCE THAT LIGHTS UP
     The words of anything marked data-light-words go from half-lit to fully
     lit as the visitor scrolls. Without this script, or for people who prefer
     less motion, the whole sentence is simply lit.
     ========================================================================== */
  function initLightWords() {
    var text = document.querySelector("[data-light-words]");
    if (!text || reduceMotion) return;

    var words = [];
    (function split(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 1) { split(child); return; }
        if (child.nodeType !== 3) return;
        var bits = document.createDocumentFragment();
        child.nodeValue.split(/(\s+)/).forEach(function (bit) {
          if (!bit.trim()) { bits.appendChild(document.createTextNode(bit)); return; }
          var span = document.createElement("span");
          span.className = "light-word";
          span.textContent = bit;
          words.push(span);
          bits.appendChild(span);
        });
        node.replaceChild(bits, child);
      });
    })(text);

    function update() {
      var box = text.getBoundingClientRect(), tall = window.innerHeight;
      var start = tall * 0.9, end = tall * 0.6;            // where the first and last words light
      var share = (start - box.top) / (start - end + box.height);
      var atEnd = tall + window.scrollY >= document.documentElement.scrollHeight - 2;
      var lit = atEnd ? words.length : Math.round(Math.max(0, Math.min(1, share)) * words.length);
      words.forEach(function (w, i) { w.classList.toggle("is-lit", i < lit); });
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }


  /* ==========================================================================
     7. THE MOVING CHART on the home page
     A slow candlestick chart with a J-curve drawing itself over the top. It
     stops when it is off screen or paused, and is a still picture for people
     who prefer less motion.
     ========================================================================== */
  function initHeroChart() {
    var canvas = document.querySelector(".hero-chart");
    if (!canvas) return;
    var hero = canvas.parentNode, ctx = canvas.getContext("2d"), button = hero.querySelector(".hero-pause");
    var w = 0, h = 0, t = reduceMotion ? 22 : 0, last = 0, paused = false, seen = true;

    // WHERE THE ARTWORK MAY GO: beside the headline on a computer, above the
    // words on a phone. Measured from the page, so it never sits on the text.
    var area = {}, wide = true;
    function setup() {
      wide = w > 820;
      var left = canvas.getBoundingClientRect().left, notice = hero.querySelector(".notice"), right = 0;
      hero.querySelectorAll(".hero-title .line > span").forEach(function (line) {
        var r = document.createRange(); r.selectNodeContents(line);
        right = Math.max(right, r.getBoundingClientRect().right - left);
      });
      area = wide
        ? { left: right + w * 0.02, right: w - Math.min(64, w * 0.045), top: 12, bottom: hero.querySelector(".cover-lines").offsetTop - 24, words: right }
        : { left: Math.max(20, w * 0.045), right: w - Math.max(20, w * 0.045), top: Math.min(6, notice.offsetTop - 106), bottom: notice.offsetTop - 16, words: notice.offsetTop };
      area.w = area.right - area.left; area.h = area.bottom - area.top;
    }
    function copper(a) { return "rgba(255,156,126," + Math.max(0, Math.min(1, a)).toFixed(3) + ")"; }
    function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
    function label(text, x, y, a, align) {
      ctx.font = "600 " + (wide ? 14 : 11) + "px Manrope, sans-serif";
      ctx.textAlign = align || "left"; ctx.textBaseline = "middle";
      if (a < 0.01) return;
      ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.4);      // a small clear space round the word
      ctx.lineWidth = 7; ctx.lineJoin = "round"; ctx.strokeStyle = "#01261A"; ctx.strokeText(text, x, y); ctx.restore();
      ctx.fillStyle = copper(a); ctx.fillText(text, x, y);
    }
    // ----------------------------------------------------------------------
    // THE CHART: a slow "live" candlestick chart with the private equity
    // J-curve drawn over the top. A fund costs money in its early years, then
    // climbs as its companies are sold. Every price here is made up by the
    // sums below: it is an illustration, not real market data.
    // ----------------------------------------------------------------------
    var START = 542;               // where in the made-up market to begin (a rising stretch)
    var EACH = 5;                  // seconds before a new candle starts
    var TICKS = 8;                 // how many times the price moves within one candle
    var LOOP = 36;                 // seconds: the J-curve draws for 14, rests, fades, starts again
    var AVERAGE = 7;               // candles in the moving average
    var MUTED = "125,156,141";     // falling candles: a soft grey-green
    var PALE = "214,228,219";      // the moving average

    // The same number always gives the same "random" answer, from 0 to 1.
    function chance(n) { var x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
    function trend(i) { return 100 + i * 0.12; }
    function closeAt(i) { return trend(i) + 5.2 * Math.sin(i * 0.23) + 3 * Math.sin(i * 0.091 + 1) + (chance(i) - 0.5) * 5; }
    function candle(i) {
      var o = closeAt(i - 1), c = closeAt(i);
      return { o: o, c: c, hi: Math.max(o, c) + chance(i + 0.3) * 1.9, lo: Math.min(o, c) - chance(i + 0.6) * 1.9, vol: 0.25 + 0.45 * chance(i + 0.8) + Math.min(0.3, Math.abs(c - o) * 0.06) };
    }
    // The newest candle, still forming. It moves in small steps, like a ticker.
    function forming(i, part) {
      var full = candle(i), k = Math.floor(part * TICKS), slide = ease((part * TICKS - k) / 0.45);
      function step(n) {
        if (n <= 0) return full.o;
        if (n >= TICKS) return full.c;
        return full.o + (full.c - full.o) * n / TICKS + (chance(i * 9 + n) - 0.42) * 2.2;
      }
      var now = { o: full.o, hi: full.o, lo: full.o, vol: full.vol * (0.1 + 0.9 * part) };
      for (var n = 0; n <= k; n++) { now.hi = Math.max(now.hi, step(n)); now.lo = Math.min(now.lo, step(n)); }
      now.c = step(k) + (step(k + 1) - step(k)) * slide;
      now.hi = Math.max(now.hi, now.c); now.lo = Math.min(now.lo, now.c);
      return now;
    }

    // The J-curve, as points: how far along, how high (0 is break-even), and
    // how steep. It is joined up smoothly between them.
    var SHAPE = [[0, 0, -2.3], [0.2, -0.27, 0], [0.42, 0, 1.65], [1, 0.66, 0.62]];
    function J(x) {
      for (var i = 0; i < 2 && x > SHAPE[i + 1][0]; i++) {}
      var a = SHAPE[i], b = SHAPE[i + 1], d = b[0] - a[0], s = (x - a[0]) / d, q = s * s, c = q * s;
      return (2 * c - 3 * q + 1) * a[1] + (c - 2 * q + s) * d * a[2] + (3 * q - 2 * c) * b[1] + (c - q) * d * b[2];
    }

    function draw(ctx, w, h, t) {
      var x0 = area.left, x1 = area.right - (wide ? 50 : 38), y0 = area.top + (wide ? 12 : 0), y2 = area.bottom;
      var strip = (y2 - y0) * (wide ? 0.11 : 0.15), y1 = y2 - strip - (wide ? 16 : 7), H = y1 - y0;
      var pitch = wide ? Math.max(19, Math.min(25, (x1 - x0) / 27)) : (w > 480 ? 21 : 13), body = Math.round(pitch * 0.56);
      var pos = START + t / EACH, newest = Math.floor(pos), part = pos - newest, first = newest - Math.ceil((x1 - x0) / pitch) - 1;
      var middle = trend(pos) - 0.5, span = wide ? 36 : 27, i, k;
      function X(n) { return x1 - body / 2 - 3 - (pos - n) * pitch; }
      function Y(p) { return y0 + H * (0.5 - (p - middle) / span); }
      function get(n) { return n === newest ? forming(n, part) : candle(n); }
      var live = get(newest), tagY = Y(live.c);
      ctx.clearRect(0, 0, w, h); ctx.lineJoin = "round"; ctx.lineCap = "butt";

      // THE GRID AND PRICE AXIS
      var gap = H > 180 ? 5 : 10, small = wide ? 12 : 10.5;
      ctx.font = "500 " + small + "px Manrope, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.lineWidth = 0.7;
      for (var p = Math.ceil((middle - span / 2) / gap) * gap; p <= middle + span / 2; p += gap) {
        var gy = Y(p), edge = ease(Math.min(gy - y0, y1 - gy) / 14);      // labels soften as they slide off
        ctx.strokeStyle = copper(0.15 * edge); ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x1 + 5, gy); ctx.stroke();
        var clear = ease((Math.abs(gy - tagY) - small * 0.9) / 8);       // and make room for the price tag
        ctx.fillStyle = copper(0.62 * edge * clear); ctx.fillText(p.toFixed(0), x1 + 11, gy);
      }
      ctx.strokeStyle = copper(0.3); ctx.beginPath(); ctx.moveTo(x1, y0); ctx.lineTo(x1, y2); ctx.moveTo(x0, y2); ctx.lineTo(x1, y2); ctx.stroke();

      // Everything that scrolls stays inside the chart.
      ctx.save(); ctx.beginPath(); ctx.rect(x0, y0 - 8, x1 - x0, y2 - y0 + 8); ctx.clip();
      ctx.strokeStyle = copper(0.11); ctx.beginPath();
      for (i = Math.ceil(first / 6) * 6; i <= newest; i += 6) { ctx.moveTo(X(i), y0); ctx.lineTo(X(i), y2); }
      ctx.stroke();

      // THE CANDLES AND VOLUME: rising = copper outline, falling = muted and filled
      for (i = first; i <= newest; i++) {
        var c = get(i), up = c.c >= c.o, cx = X(i), top = Y(Math.max(c.o, c.c)), low = Math.max(top + 1.5, Y(Math.min(c.o, c.c)));
        var tone = up ? "255,156,126" : MUTED;
        ctx.strokeStyle = "rgba(" + tone + "," + (up ? 0.8 : 0.85) + ")"; ctx.lineWidth = wide ? 1.1 : 1;
        ctx.beginPath(); ctx.moveTo(cx, Y(c.hi)); ctx.lineTo(cx, top); ctx.moveTo(cx, low); ctx.lineTo(cx, Y(c.lo)); ctx.stroke();
        ctx.beginPath(); ctx.rect(cx - body / 2, top, body, low - top);
        ctx.fillStyle = up ? "#01261A" : "rgba(" + MUTED + ",0.5)"; ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(" + tone + "," + (up ? 0.42 : 0.36) + ")";
        ctx.fillRect(cx - body * 0.3, y2 - strip * c.vol, body * 0.6, strip * c.vol);
      }

      // THE MOVING AVERAGE
      ctx.beginPath();
      for (i = first - 1; i <= newest; i++) {
        var sum = i === newest ? live.c : closeAt(i);
        for (k = 1; k < AVERAGE; k++) sum += closeAt(i - k);
        if (i < first) ctx.moveTo(X(i), Y(sum / AVERAGE)); else ctx.lineTo(X(i), Y(sum / AVERAGE));
      }
      ctx.strokeStyle = "rgba(" + PALE + ",0.6)"; ctx.lineWidth = wide ? 1.3 : 1.1; ctx.stroke();
      ctx.restore();

      // Says plainly that this is not real market data.
      label("Illustrative", x0 + 8, y0 + (wide ? 14 : 8), 0.75);

      // THE LATEST PRICE: a dotted line across, and a tag on the axis
      ctx.setLineDash([2, 4]); ctx.strokeStyle = copper(0.5); ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(x0, tagY); ctx.lineTo(x1, tagY); ctx.stroke(); ctx.setLineDash([]);

      // THE J-CURVE, the main line. A dark edge lifts it off the candles.
      var now = t % LOOP, drawn = ease(now / 14), gone = ease((LOOP - now) / 3), zero = y0 + H * 0.7, N = wide ? 160 : 100;
      var end = x1 - (wide ? 10 : 6);
      function JX(s) { return x0 + (end - x0) * s; }
      function JY(s) { return zero - J(s) * H; }
      if (wide && end - x0 > 480) {
        label("Capital invested", JX(0.2), zero + H * 0.11, 0.85 * gone * ease((drawn - 0.2) / 0.15), "center");
        label("Capital returned", JX(0.8), zero + H * 0.2, 0.85 * gone * ease((drawn - 0.65) / 0.15), "center");
      }
      ctx.lineCap = "round"; ctx.beginPath();
      for (i = 0; i <= N; i++) { var s = i / N * drawn; if (i) ctx.lineTo(JX(s), JY(s)); else ctx.moveTo(JX(s), JY(s)); }
      ctx.globalAlpha = gone;
      ctx.strokeStyle = "#01261A"; ctx.lineWidth = wide ? 5.5 : 4; ctx.stroke();
      ctx.strokeStyle = copper(1); ctx.lineWidth = wide ? 2.8 : 2.1; ctx.stroke();
      ctx.beginPath(); ctx.arc(JX(drawn), JY(drawn), wide ? 4.5 : 3.2, 0, 7); ctx.fillStyle = copper(1); ctx.fill();
      ctx.beginPath(); ctx.arc(JX(drawn), JY(drawn), wide ? 10 : 7, 0, 7); ctx.strokeStyle = copper(0.45); ctx.lineWidth = 0.9; ctx.stroke();
      ctx.globalAlpha = 1;

      // The tag goes on last, so nothing crosses it.
      var tall = wide ? 22 : 17;
      ctx.fillStyle = copper(1); ctx.beginPath();
      ctx.moveTo(x1 + 1, tagY); ctx.lineTo(x1 + 7, tagY - tall / 2); ctx.lineTo(area.right, tagY - tall / 2); ctx.lineTo(area.right, tagY + tall / 2); ctx.lineTo(x1 + 7, tagY + tall / 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#01261A"; ctx.font = "700 " + small + "px Manrope, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(live.c.toFixed(1), (x1 + 6 + area.right) / 2, tagY + 0.5);
    }

    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      setup();
      draw(ctx, w, h, t);
    }
    function loop(now) {
      requestAnimationFrame(loop);
      if (now - last < 32) return;                       // about 30 pictures a second
      var step = Math.min((now - last) / 1000, 0.1); last = now;
      if (paused || !seen) return;
      t += step; draw(ctx, w, h, t);
    }
    new ResizeObserver(size).observe(canvas);
    if (document.fonts) document.fonts.ready.then(size);  // measure again once the fonts arrive
    size();
    if (!reduceMotion) {
      new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(canvas);
      requestAnimationFrame(loop);
    }
    button.addEventListener("click", function () {
      paused = !paused;
      button.setAttribute("aria-pressed", paused);
    });
  }


  /* ==========================================================================
     8. SCROLL ANIMATIONS
     Headings, rows and cards rise gently into place as they reach the screen.
     To leave something out, remove its name from the list below.
     ========================================================================== */
  function initReveal() {
    if (reduceMotion || !window.IntersectionObserver) return;
    var things = document.querySelectorAll(
      ".section .eyebrow, .section .section-title, .section .section-intro, .about-subtitle, .about-text, " +
      ".glossary-jump, .pillar, .topic-list li, .glossary-list > div, .carousel, .profile-card, .library, .feed, " +
      ".instagram-feed, .section .button-row, .cta-text, .ev-heading, .status-pill, .events-list .event, " +
      "#upcoming-list .empty-note, .ev-close-title, .social-card, .contact-list li");
    var watcher = new IntersectionObserver(function (entries) {
      var order = 0;
      entries.forEach(function (entry) {
        // Show it once it is on screen, or if the visitor has jumped past it.
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
        entry.target.style.setProperty("--wait", Math.min(order++, 5) * 0.07 + "s");   // neighbours follow one another
        entry.target.classList.add("is-in");
        watcher.unobserve(entry.target);
        // Tidy up afterwards, so hover effects keep their own timing.
        setTimeout(function () { entry.target.classList.remove("reveal", "is-in"); }, 1500);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    things.forEach(function (el) { el.classList.add("reveal"); watcher.observe(el); });
  }


  /* ==========================================================================
     9. THE MENU BUTTON on phones
     ========================================================================== */
  function initMenu() {
    var button = document.querySelector(".menu-button"), menu = document.getElementById("menu");
    if (!button || !menu) return;
    function show(open) {
      menu.classList.toggle("is-open", open);
      button.setAttribute("aria-expanded", open);
      button.textContent = open ? "Close" : "Menu";
    }
    button.addEventListener("click", function () { show(!menu.classList.contains("is-open")); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("is-open")) { show(false); button.focus(); }
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".nav")) show(false);
    });
  }


  /* ==========================================================================
     10. THE VAULT on the About page
     One safe-deposit box opens as another closes, every few seconds, so three
     are open at a time. It stops when paused, off screen or behind another tab,
     and stays still for people who prefer less motion.
     ========================================================================== */
  function initVault() {
    var vault = document.querySelector(".vault");
    if (!vault || reduceMotion) return;
    var EVERY = 2600;                             // milliseconds between doors
    var ORDER = [8, 3, 1, 5, 6, 2, 4, 0, 7];      // the order the boxes open in (0 is the first)
    var boxes = vault.querySelectorAll(".vault-box"), button = vault.querySelector(".hero-pause");
    var next = 3, paused = false, seen = true;    // the first three start open, in about.html

    setInterval(function () {
      if (paused || !seen || document.hidden) return;
      boxes[ORDER[(next + ORDER.length - 3) % ORDER.length]].classList.remove("is-open");
      boxes[ORDER[next]].classList.add("is-open");
      next = (next + 1) % ORDER.length;
    }, EVERY);
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(vault);
    }
    button.addEventListener("click", function () {
      paused = !paused;
      button.setAttribute("aria-pressed", paused);
    });
  }


  initMenu();
  initVault();
  initEvents();
  initCarousel();
  initProfiles();
  initSubstack();
  initLibrary();
  initLightWords();
  initHeroChart();
  initReveal();       // last, so it finds everything the parts above have built
})();
