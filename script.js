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


  initEvents();
  initCarousel();
  initProfiles();
  initSubstack();
  initLibrary();
  initLightWords();
})();
