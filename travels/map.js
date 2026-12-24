/* ==========================================================================
   Travels map: a hand-styled world map with a pin for each place and a
   drawn route for each bike trip.

   Places come from travels/places.js, trips from travels/trips.js. The
   country shapes (travels/world.js) and the routes (travels/rides.js) are
   only loaded the first time the Travels tab is opened. Drag to move,
   scroll or pinch to zoom, click a pin or a route for its card.
   No libraries, no outside services.
   ========================================================================== */

(function () {
  "use strict";

  var host = document.querySelector("[data-map]");
  if (!host) return;

  var SVGNS = "http://www.w3.org/2000/svg";
  var scriptSrc = document.currentScript && document.currentScript.src;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var places = (window.TRAVELS || []).filter(function (p) {
    return p && typeof p.lat === "number" && typeof p.lon === "number";
  });
  var tripInfo = (window.TRIPS || []).filter(function (t) { return t && t.id; });

  /* Each trip's own color (trips.js can set one), and one color per day
     of a trip once it's open, all taken from the painting. */
  var TRIP_COLORS = ["#22507a", "#86386b", "#2f5a3c", "#9a5a1f"];
  var DAY_COLORS = ["#b3352b", "#d9852b", "#3f7d4f", "#3d6fa5", "#8a5a9e", "#b8892a"];

  /* Country names in the map data are formal; accept everyday ones too. */
  var ALIASES = {
    "united states": "united states of america", "usa": "united states of america",
    "us": "united states of america", "america": "united states of america",
    "uk": "united kingdom", "england": "united kingdom", "scotland": "united kingdom",
    "wales": "united kingdom", "northern ireland": "united kingdom", "great britain": "united kingdom",
    "czech republic": "czechia", "the netherlands": "netherlands", "holland": "netherlands",
    "bosnia": "bosnia and herz.", "bosnia and herzegovina": "bosnia and herz.",
    "dominican republic": "dominican rep.", "vatican": "vatican", "vatican city": "vatican",
    "south korea": "south korea", "korea": "south korea", "turkiye": "turkey"
  };
  function countryKey(name) {
    var k = String(name || "").trim().toLowerCase();
    return ALIASES[k] || k;
  }

  /* ---------------------------------------------------------------- start */

  var started = false;
  function maybeStart() {
    var view = document.getElementById("travels");
    if (!started && view && !view.hidden) start();
  }
  document.addEventListener("viewchange", maybeStart);
  maybeStart();

  function loadScript(name, done, failed) {
    var s = document.createElement("script");
    s.src = scriptSrc ? new URL(name, scriptSrc).href : "travels/" + name;
    s.onload = done;
    s.onerror = failed || done;
    document.head.appendChild(s);
  }

  function start() {
    started = true;
    /* After the countries: US state lines (for close-up views), then the
       bike routes. The map still works if either of those fails to load. */
    function afterWorld() {
      if (window.US_STATES) afterStates();
      else loadScript("states.js", afterStates, afterStates);
    }
    function afterStates() {
      if (window.RIDES || !tripInfo.length) build();
      else loadScript("rides.js", build, build);
    }
    if (window.WORLD_MAP) afterWorld();
    else loadScript("world.js", afterWorld, function () { host.setAttribute("data-state", "error"); });
  }

  /* ------------------------------------------------------------- helpers */

  function svgEl(name, attrs, parent) {
    var n = document.createElementNS(SVGNS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function htmlEl(name, cls, parent, text) {
    var n = document.createElement(name);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function label(p) { return [p.place, p.region, p.country].filter(Boolean).join(", "); }

  function miles(km) { return km * 0.621371; }
  function fmtMi(km, digits) { return miles(km).toFixed(digits) + " mi"; }
  function fmtFt(m) { return (Math.round(m * 3.28084 / 10) * 10).toLocaleString("en-US") + " ft"; }

  /* ----------------------------------------------------------- the map */

  function build() {
    var M = window.WORLD_MAP;
    var W = M.width, H = M.height;
    host.setAttribute("data-state", "ready");

    function project(lon, lat) {
      var l = lon * Math.PI / 180, ph = lat * Math.PI / 180;
      var p2 = ph * ph, p4 = p2 * p2;
      var x = l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)));
      var y = ph * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)));
      return [x * M.scale + M.ox, -y * M.scale + M.oy];
    }

    /* Trips: routes from rides.js joined with names/notes from trips.js. */
    var rides = window.RIDES || {};
    var trips = [];
    tripInfo.forEach(function (info, listIndex) {
      var ride = rides[info.id];
      if (!ride || !ride.days || !ride.days.length) return;
      var t = { info: info, listIndex: listIndex, days: [], km: 0, climb: 0,
                color: info.color || TRIP_COLORS[trips.length % TRIP_COLORS.length],
                box: { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity } };
      ride.days.forEach(function (d, n) {
        var day = { n: n, info: (info.days || [])[n] || {}, color: DAY_COLORS[n % DAY_COLORS.length],
                    xs: [], ys: [], km: d.km, ele: d.ele, distKm: d.distKm, climbM: d.climbM,
                    box: { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity } };
        for (var i = 0; i < d.lon.length; i++) {
          var xy = project(d.lon[i], d.lat[i]);
          day.xs.push(xy[0]); day.ys.push(xy[1]);
          [day.box, t.box].forEach(function (b) {
            b.x0 = Math.min(b.x0, xy[0]); b.x1 = Math.max(b.x1, xy[0]);
            b.y0 = Math.min(b.y0, xy[1]); b.y1 = Math.max(b.y1, xy[1]);
          });
        }
        t.km += d.distKm; t.climb += d.climbM;
        t.days.push(day);
      });
      /* All of the trip's points in one run, for the climbing profile. */
      t.all = [];
      t.days.forEach(function (day) {
        for (var i = 0; i < day.xs.length; i++) t.all.push({ day: day, i: i, km: day.km[i], ele: day.ele[i] });
      });
      /* Its marker sits halfway along, so trips from the same start don't stack. */
      var mid = t.all[Math.floor(t.all.length / 2)];
      t.mx = mid.day.xs[mid.i]; t.my = mid.day.ys[mid.i];
      trips.push(t);
    });

    /* Pins grouped by country, for shading the places you've been. */
    var pinsByCountry = {};
    places.forEach(function (p) {
      var k = countryKey(p.country);
      (pinsByCountry[k] = pinsByCountry[k] || []).push(project(p.lon, p.lat));
    });

    /* SVG layers: sea, graticule, countries, outline, routes, pins. */
    var svg = svgEl("svg", {
      "class": "map__svg", "aria-label": "World map of places I've been and bike trips",
      role: "group", preserveAspectRatio: "none"
    });
    var defs = svgEl("defs", {}, svg);
    var clip = svgEl("clipPath", { id: "map-clip" }, defs);
    svgEl("path", { d: M.outline }, clip);

    var world = svgEl("g", { "clip-path": "url(#map-clip)" }, svg);
    svgEl("path", { "class": "map__sea", d: M.outline }, world);
    svgEl("path", { "class": "map__grat", d: M.graticule }, world);
    var land = svgEl("g", { "class": "map__land" }, world);
    var visitedLayer = svgEl("g", { "class": "map__visited" }, world);
    var visitedCountries = [];
    M.countries.forEach(function (c) {
      var path = svgEl("path", { d: c.d }, land);
      svgEl("title", {}, path).textContent = c.n;
      var here = pinsByCountry[c.n.toLowerCase()];
      if (here) visitedCountries.push({ d: c.d, pins: here });
    });
    if (window.US_STATES) svgEl("path", { "class": "map__states", d: window.US_STATES.borders }, world);
    svgEl("path", { "class": "map__edge", d: M.outline }, svg);

    /* Everything that should stay the same size on screen at any zoom
       (pins, markers) goes in this list; setView rescales them. */
    var scaled = [];
    function addScaled(el, x, y) { var item = { el: el, x: x, y: y }; scaled.push(item); return item; }

    /* State names, shown once you're zoomed in close. */
    var labelLayer = svgEl("g", { "class": "map__labels", "aria-hidden": "true" }, svg);
    ((window.US_STATES || {}).labels || []).forEach(function (l) {
      if (l[0] === "District of Columbia") return;
      var t = svgEl("text", { "text-anchor": "middle", dy: "0.35em" }, labelLayer);
      t.textContent = l[0];
      addScaled(t, l[1], l[2]);
    });

    /* Routes. */
    var routeLayer = svgEl("g", { "class": "map__routes" }, svg);
    function lineD(day, upto) {
      var n = upto == null ? day.xs.length : upto;
      if (n < 2) return "";
      var s = "M" + day.xs[0].toFixed(4) + " " + day.ys[0].toFixed(4) + "L";
      var parts = [];
      for (var i = 1; i < n; i++) parts.push(day.xs[i].toFixed(4) + " " + day.ys[i].toFixed(4));
      return s + parts.join(" ");
    }
    trips.forEach(function (t, ti) {
      t.g = svgEl("g", { "class": "trip", "data-t": ti, style: "--trip:" + t.color }, routeLayer);
      t.days.forEach(function (day) {
        var d = lineD(day);
        day.halo = svgEl("path", { "class": "route__halo", d: d }, t.g);
        day.line = svgEl("path", { "class": "route__line", d: d, style: "--day:" + day.color }, t.g);
      });
      t.days.forEach(function (day) {
        svgEl("path", { "class": "route__hit", d: lineD(day), "data-t": ti }, t.g);
      });
      /* Where the ride starts (and ends, if it isn't a loop). */
      var d0 = t.days[0], dn = t.days[t.days.length - 1];
      var sx = d0.xs[0], sy = d0.ys[0], ex = dn.xs[dn.xs.length - 1], ey = dn.ys[dn.ys.length - 1];
      var loop = Math.hypot(ex - sx, ey - sy) < W / 3000;
      [[sx, sy, loop ? "Start and finish" : "Start"]].concat(loop ? [] : [[ex, ey, "Finish"]]).forEach(function (e) {
        var g = svgEl("g", { "class": "trip-end" }, t.g);
        svgEl("circle", { r: 6 }, g);
        svgEl("circle", { "class": "trip-end__dot", r: 2.4 }, g);
        svgEl("title", {}, g).textContent = e[2];
        addScaled(g, e[0], e[1]);
      });
      /* Tents at each overnight stop (shown when the trip is open). */
      t.days.slice(0, -1).forEach(function (day) {
        var n = day.xs.length - 1;
        var camp = svgEl("g", { "class": "camp" }, t.g);
        svgEl("path", { d: "M0 -8.5L8.5 6H-8.5Z" }, camp);
        svgEl("path", { "class": "camp__door", d: "M0 -1.5L3 6H-3Z" }, camp);
        svgEl("title", {}, camp).textContent = "Night " + (day.n + 1);
        addScaled(camp, day.xs[n], day.ys[n]);
      });
      /* Photos pinned along the route (any photo with at: [lat, lon]). */
      var info = t.info;
      var tripPhotos = (info.photos || []).slice();
      (info.days || []).forEach(function (d) { tripPhotos = tripPhotos.concat(d.photos || []); });
      tripPhotos.forEach(function (ph) {
        if (!ph || !ph.src || !ph.at || ph.at.length !== 2) return;
        var xy = project(ph.at[1], ph.at[0]);
        var g = svgEl("g", { "class": "photo-pin", tabindex: "0", role: "button",
                             "aria-label": "Photo" + (ph.caption ? ": " + ph.caption : "") }, t.g);
        svgEl("circle", { r: 7 }, g);
        svgEl("circle", { "class": "photo-pin__lens", r: 2.6 }, g);
        g._photo = ph;
        g.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLightbox(ph); }
        });
        addScaled(g, xy[0], xy[1]);
      });
    });

    /* The dot that follows your finger along the climbing profile. */
    var cursor = svgEl("g", { "class": "route-cursor" }, svg);
    svgEl("circle", { r: 6.5 }, cursor);
    cursor.style.display = "none";
    var cursorItem = addScaled(cursor, 0, 0);

    /* Pins. */
    var pinLayer = svgEl("g", { "class": "map__pins" }, svg);
    var pins = places.map(function (p, i) {
      var xy = project(p.lon, p.lat);
      var g = svgEl("g", {
        "class": "pin", tabindex: "0", role: "button", "aria-label": label(p), "data-i": i
      }, pinLayer);
      svgEl("circle", { "class": "pin__halo", r: 11 }, g);
      svgEl("circle", { "class": "pin__dot", r: 5.5 }, g);
      g.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(i, true); }
      });
      addScaled(g, xy[0], xy[1]);
      return { el: g, x: xy[0], y: xy[1] };
    });
    /* Trip markers: green, with a little wheel. */
    trips.forEach(function (t, ti) {
      var g = svgEl("g", {
        "class": "pin pin--trip", tabindex: "0", role: "button",
        "aria-label": (t.info.title || "Bike trip") + ", bike trip", "data-t": ti,
        style: "--trip:" + t.color
      }, pinLayer);
      svgEl("circle", { "class": "pin__halo", r: 15 }, g);
      svgEl("circle", { "class": "pin__dot", r: 11 }, g);
      /* A little bicycle. */
      svgEl("circle", { "class": "pin__bike", cx: -4.4, cy: 2, r: 3.1 }, g);
      svgEl("circle", { "class": "pin__bike", cx: 4.4, cy: 2, r: 3.1 }, g);
      svgEl("path", { "class": "pin__bike",
        d: "M-4.4 2H0L-1.6-3.1H2.7L0 2M-4.4 2L-1.6-3.1M2.7-3.1L4.4 2M2.7-3.1L2.2-4.6H3.8M-2.7-3.6H-0.6" }, g);
      svgEl("title", {}, g).textContent = (t.info.title || "Bike trip") + " bike trip";
      g.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectTrip(ti); }
      });
      t.marker = g;
      t.markerItem = addScaled(g, t.mx, t.my);
    });

    host.innerHTML = "";
    host.appendChild(svg);

    /* Shade the visited part of a country: the land that holds a pin plus
       nearby islands (Long Island, Sicily, Corsica), but not far-off
       territories (French Guiana, Alaska, Hawaii, the Canaries). If a pin is
       only on a tiny island (Montreal) or just off the coastline, the main
       landmass counts as visited too. */
    var NEAR = W * 0.016;                     // about 5 degrees
    function gap(a, b) {
      var dx = Math.max(0, a.x - (b.x + b.w), b.x - (a.x + a.w));
      var dy = Math.max(0, a.y - (b.y + b.h), b.y - (a.y + a.h));
      return Math.hypot(dx, dy);
    }
    visitedCountries.forEach(function (v) {
      var pieces = v.d.split(/(?=M)/).map(function (d) {
        var path = svgEl("path", { d: d }, visitedLayer);
        var b = path.getBBox();
        return { el: path, box: { x: b.x, y: b.y, w: b.width, h: b.height }, area: b.width * b.height };
      });
      var biggest = pieces.reduce(function (a, b) { return b.area > a.area ? b : a; });
      var core = pieces.filter(function (piece) {
        if (!piece.el.isPointInFill || typeof DOMPoint !== "function") return false;
        return v.pins.some(function (xy) { return piece.el.isPointInFill(new DOMPoint(xy[0], xy[1])); });
      });
      if (core.every(function (piece) { return piece.area < biggest.area * 0.01; }) && core.indexOf(biggest) === -1) {
        core.push(biggest);
      }
      pieces.forEach(function (piece) {
        var near = core.some(function (c) { return c === piece || gap(c.box, piece.box) < NEAR; });
        if (!near) visitedLayer.removeChild(piece.el);
      });
    });

    /* Zoom buttons. */
    var controls = htmlEl("div", "map__controls", host);
    function ctrl(text, aria, fn) {
      var b = htmlEl("button", "map__ctrl", controls, text);
      b.type = "button"; b.setAttribute("aria-label", aria);
      b.addEventListener("click", fn);
    }
    ctrl("+", "Zoom in", function () { animateTo({ cx: view.cx, cy: view.cy, w: view.w / 1.8 }); });
    ctrl("−", "Zoom out", function () { animateTo({ cx: view.cx, cy: view.cy, w: view.w * 1.8 }); });
    ctrl("○", "Show everything", function () { closeCard(); animateTo(fitAll()); });

    /* The card for the selected place or trip. */
    var card = htmlEl("div", "map-card", host);
    card.hidden = true;
    var closeBtn = htmlEl("button", "map-card__close", card, "×");
    closeBtn.type = "button"; closeBtn.setAttribute("aria-label", "Close");
    closeBtn.addEventListener("click", function () { closeCard(); });
    var cardTitle = htmlEl("h3", "map-card__place", card);
    var cardMeta = htmlEl("p", "map-card__meta", card);
    var cardNote = htmlEl("p", "map-card__note", card);
    var cardTrip = htmlEl("div", "trip-card", card);
    var cardPhotos = htmlEl("div", "map-card__photos", card);

    function fillPhotos(container, photos) {
      container.innerHTML = "";
      (photos || []).forEach(function (ph) {
        if (!ph || !ph.src) return;
        var b = htmlEl("button", "map-card__photo", container);
        b.type = "button";
        b.setAttribute("aria-label", "Open photo" + (ph.caption ? ": " + ph.caption : ""));
        var img = htmlEl("img", "", b);
        img.src = ph.src; img.alt = ph.caption || ""; img.loading = "lazy";
        b.addEventListener("click", function () { openLightbox(ph); });
      });
      container.hidden = !container.children.length;
    }

    /* ---------------------------------------------------- view state */

    var cw = 1, ch = 1;                       // host size in CSS px
    var view = { cx: W / 2, cy: H / 2, w: W };

    function aspect() { return ch / cw; }
    function maxW() { return Math.max(W, H / aspect()); }
    function minW() { return W / 1500; }      // deep enough to follow a bike route

    function clampView(v) {
      var w = Math.min(maxW(), Math.max(minW(), v.w));
      var h = w * aspect();
      var cx = w >= W ? W / 2 : Math.min(W - w / 2, Math.max(w / 2, v.cx));
      var cy = h >= H ? H / 2 : Math.min(H - h / 2, Math.max(h / 2, v.cy));
      return { cx: cx, cy: cy, w: w };
    }

    function setView(v) {
      view = clampView(v);
      var h = view.w * aspect();
      svg.setAttribute("viewBox",
        (view.cx - view.w / 2) + " " + (view.cy - h / 2) + " " + view.w + " " + h);
      var k = view.w / cw;                    // map units per screen pixel
      spreadTripMarkers(k);
      scaled.forEach(function (p) {
        p.el.setAttribute("transform", "translate(" + p.x + " " + p.y + ") scale(" + k + ")");
      });
      /* Trip markers fade out once you're close enough to see the route itself. */
      routeLayer.classList.toggle("is-close", view.w < W / 40);
      pinLayer.classList.toggle("is-close", view.w < W / 40);
      labelLayer.classList.toggle("is-shown", view.w < W / 22);
      positionCard();
    }

    /* Trips that start near each other would hide each other's marker at
       far zooms: line those up side by side instead. */
    function spreadTripMarkers(k) {
      var gapPx = 28, done = [];
      trips.forEach(function (t) {
        if (done.indexOf(t) !== -1) return;
        var group = trips.filter(function (u) {
          return done.indexOf(u) === -1 && Math.hypot(u.mx - t.mx, u.my - t.my) < gapPx * k;
        });
        var cx = group.reduce(function (s, u) { return s + u.mx; }, 0) / group.length;
        var cy = group.reduce(function (s, u) { return s + u.my; }, 0) / group.length;
        group.forEach(function (u, j) {
          var many = group.length > 1;
          u.markerItem.x = many ? cx + (j - (group.length - 1) / 2) * gapPx * k : u.mx;
          u.markerItem.y = many ? cy : u.my;
          done.push(u);
        });
      });
    }

    function toScreen(x, y) {
      var h = view.w * aspect();
      return [(x - (view.cx - view.w / 2)) / view.w * cw, (y - (view.cy - h / 2)) / h * ch];
    }
    function toMap(px, py) {
      var h = view.w * aspect();
      return [view.cx - view.w / 2 + px / cw * view.w, view.cy - h / 2 + py / ch * h];
    }

    function zoomAt(factor, px, py) {
      var before = toMap(px, py);
      var w = Math.min(maxW(), Math.max(minW(), view.w / factor));
      var f = w / view.w;
      setView({ cx: before[0] + (view.cx - before[0]) * f, cy: before[1] + (view.cy - before[1]) * f, w: w });
    }

    /* Where the map starts (and where "Show everything" goes back to): the
       whole world on a wide screen; on a narrow one, where the whole world
       would be a thin strip, zoomed in so the pins fill the screen. */
    function fitAll() {
      if (cw >= 640) return { cx: W / 2, cy: H / 2, w: maxW() };
      var xs = pins.map(function (p) { return p.x; }).concat(trips.map(function (t) { return t.mx; }));
      var ys = pins.map(function (p) { return p.y; }).concat(trips.map(function (t) { return t.my; }));
      if (!xs.length) return { cx: W / 2, cy: H / 2, w: W };
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
      var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
      var w = Math.max((x1 - x0) * 1.15, (y1 - y0) * 1.3 / aspect(), W / 9);
      return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: w };
    }

    /* How far in from the map's sides the buttons and cards sit (more on
       the blended map, whose edges fade into the painting). */
    function edge() {
      return Math.max(10, cw - (controls.offsetLeft + controls.offsetWidth));
    }

    /* Fit a box into the part of the map between the given margins (px). */
    function fitBox(b, padL, padR, padT, padB) {
      var availW = Math.max(80, cw - padL - padR), availH = Math.max(80, ch - padT - padB);
      var bw = Math.max(b.x1 - b.x0, 1e-3), bh = Math.max(b.y1 - b.y0, 1e-3);
      var upp = Math.max(bw / availW, bh / availH);
      return {
        cx: (b.x0 + b.x1) / 2 - ((padL - padR) / 2) * upp,
        cy: (b.y0 + b.y1) / 2 - ((padT - padB) / 2) * upp,
        w: upp * cw
      };
    }

    /* Smooth moves (skipped for people who prefer reduced motion). */
    var anim = null, animSafety = null;
    function stopAnim() {
      if (anim) { cancelAnimationFrame(anim); anim = null; }
      if (animSafety) { clearTimeout(animSafety); animSafety = null; }
    }
    function animateTo(target) {
      stopAnim();
      target = clampView(target);
      if (reduceMotion) { setView(target); return; }
      var s = { cx: view.cx, cy: view.cy, w: view.w }, t0 = performance.now(), D = 800;
      /* If the browser stops drawing frames (e.g. a background tab), still end up there. */
      animSafety = setTimeout(function () { stopAnim(); setView(target); }, D + 200);
      (function step(now) {
        var t = Math.min(1, (now - t0) / D);
        var e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        setView({
          cx: s.cx + (target.cx - s.cx) * e,
          cy: s.cy + (target.cy - s.cy) * e,
          w: s.w * Math.pow(target.w / s.w, e)
        });
        if (t < 1) anim = requestAnimationFrame(step);
        else stopAnim();
      })(t0);
    }

    /* ---------------------------------------------------- the card */

    var active = -1;          // selected place
    var activeTrip = -1;      // selected trip

    function resetCard() {
      card.classList.remove("is-trip");
      cardTrip.innerHTML = "";
      cardTrip.hidden = true;
    }

    function select(i, fly) {
      clearTrip();
      resetCard();
      var p = places[i];
      active = i;
      pins.forEach(function (pin, j) { pin.el.classList.toggle("is-active", j === i); });
      cardTitle.textContent = p.place;
      cardMeta.textContent = [[p.region, p.country].filter(Boolean).join(", "), p.status].filter(Boolean).join(" · ");
      cardMeta.hidden = !cardMeta.textContent;
      cardNote.textContent = p.note || "";
      cardNote.hidden = !p.note;
      fillPhotos(cardPhotos, p.photos);
      card.hidden = false;
      if (fly) {
        var w = Math.min(view.w, W / 8), h = w * aspect();
        /* Leave room for the card: above the pin on wide maps; on narrow ones
           the card sits along the bottom, so put the pin in the top third. */
        var cy = cw < 520 ? pins[i].y + h * 0.22 : pins[i].y - h * 0.12;
        animateTo({ cx: pins[i].x, cy: cy, w: w });
      }
      positionCard();
    }

    /* --- trips --- */

    var drawAnim = null, drawSafety = null;
    function stopDraw(t) {
      if (drawAnim) { cancelAnimationFrame(drawAnim); drawAnim = null; }
      if (drawSafety) { clearTimeout(drawSafety); drawSafety = null; }
      if (t) t.days.forEach(function (day) { var d = lineD(day); day.line.setAttribute("d", d); day.halo.setAttribute("d", d); });
    }
    /* Draw the route in, day by day, as if being ridden. */
    function drawIn(t) {
      stopDraw();
      if (reduceMotion) return;
      var D = 2200, t0 = performance.now() + 350;
      t.days.forEach(function (day) { day.line.setAttribute("d", ""); day.halo.setAttribute("d", ""); });
      drawSafety = setTimeout(function () { stopDraw(t); }, D + 900);
      (function step(now) {
        var f = Math.max(0, Math.min(1, (now - t0) / D));
        var e = 1 - Math.pow(1 - f, 2);
        var kmNow = e * t.all[t.all.length - 1].km;
        t.days.forEach(function (day) {
          var n = 0;
          while (n < day.km.length && day.km[n] <= kmNow) n++;
          var d = lineD(day, n);
          day.line.setAttribute("d", d); day.halo.setAttribute("d", d);
        });
        if (f < 1) drawAnim = requestAnimationFrame(step);
        else stopDraw(t);
      })(performance.now());
    }

    function clearTrip() {
      if (activeTrip < 0) return;
      var t = trips[activeTrip];
      stopDraw(t);
      t.g.classList.remove("is-active", "has-focus");
      t.days.forEach(function (day) { day.line.classList.remove("is-focus"); });
      t.marker.classList.remove("is-active");
      routeLayer.classList.remove("has-active");
      cursor.style.display = "none";
      activeTrip = -1;
    }

    function focusDay(t, n) {
      var focused = n != null && !t.days[n].line.classList.contains("is-focus");
      t.g.classList.toggle("has-focus", focused);
      t.days.forEach(function (day, j) { day.line.classList.toggle("is-focus", focused && j === n); });
      cardTrip.querySelectorAll(".trip-day").forEach(function (row, j) {
        row.classList.toggle("is-focus", focused && j === n);
        row.setAttribute("aria-pressed", focused && j === n ? "true" : "false");
      });
      animateTo(fitTrip(focused ? t.days[n].box : t.box));
    }

    function fitTrip(box) {
      var side = edge() + 30, top = controls.offsetTop + 24;
      if (cw >= 640) return fitBox(box, card.offsetLeft + card.offsetWidth + 30, side, top, top);
      /* Narrow screens: above the docked card, and clear of the zoom buttons. */
      var right = cw - controls.offsetLeft + 12;
      return fitBox(box, right, right, top, ch - card.offsetTop + 16);
    }

    function selectTrip(ti) {
      var t = trips[ti];
      if (!t) return;
      clearTrip();
      active = -1;
      pins.forEach(function (pin) { pin.el.classList.remove("is-active"); });
      activeTrip = ti;
      routeLayer.classList.add("has-active");
      t.g.classList.add("is-active");
      t.marker.classList.add("is-active");
      routeLayer.appendChild(t.g);            // draw it above the other trips

      resetCard();
      card.classList.add("is-trip");
      cardTitle.textContent = t.info.title || "Bike trip";
      cardMeta.textContent = [t.info.kind, t.days.length + (t.days.length === 1 ? " day" : " days")]
        .filter(Boolean).join(" · ");
      cardMeta.hidden = false;
      cardNote.textContent = t.info.note || "";
      cardNote.hidden = !t.info.note;
      buildTripCard(t);
      fillPhotos(cardPhotos, t.info.photos);
      card.hidden = false;
      positionCard();

      animateTo(fitTrip(t.box));
      drawIn(t);
    }

    function buildTripCard(t) {
      cardTrip.hidden = false;
      htmlEl("p", "trip-card__stats", cardTrip,
        fmtMi(t.km, 0) + " · " + fmtFt(t.climb) + " of climbing");

      /* Climbing profile, colored by day. Run a finger along it to follow
         the route on the map. */
      var prof = htmlEl("div", "trip-profile", cardTrip);
      var PW = 300, PH = 64;
      var kmMax = t.all[t.all.length - 1].km, kmMin = t.all[0].km;
      var eMin = Infinity, eMax = -Infinity;
      t.all.forEach(function (p) { eMin = Math.min(eMin, p.ele); eMax = Math.max(eMax, p.ele); });
      var pad = Math.max(10, (eMax - eMin) * 0.12);
      function px(km) { return (km - kmMin) / (kmMax - kmMin) * PW; }
      function py(e) { return PH - (e - (eMin - pad)) / ((eMax + pad) - (eMin - pad)) * PH; }
      var ps = svgEl("svg", { viewBox: "0 0 " + PW + " " + PH, preserveAspectRatio: "none",
                              "class": "trip-profile__svg", "aria-hidden": "true" }, prof);
      t.days.forEach(function (day) {
        var pts = [];
        for (var i = 0; i < day.km.length; i++) pts.push(px(day.km[i]).toFixed(1) + " " + py(day.ele[i]).toFixed(1));
        if (pts.length < 2) return;
        var x0 = px(day.km[0]).toFixed(1), x1 = px(day.km[day.km.length - 1]).toFixed(1);
        svgEl("path", { "class": "trip-profile__area", d: "M" + x0 + " " + PH + "L" + pts.join("L") + "L" + x1 + " " + PH + "Z",
                        style: "--day:" + day.color }, ps);
        svgEl("path", { "class": "trip-profile__line", d: "M" + pts.join("L"), style: "--day:" + day.color }, ps);
      });
      var guide = svgEl("line", { "class": "trip-profile__guide", y1: 0, y2: PH, x1: -10, x2: -10 }, ps);
      var readout = htmlEl("p", "trip-profile__readout", prof,
        "Highest point " + fmtFt(eMax) + ". Slide along to follow the route.");

      function at(e) {
        var r = ps.getBoundingClientRect();
        var km = kmMin + Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (kmMax - kmMin);
        var lo = 0, hi = t.all.length - 1;
        while (lo < hi) { var mid = (lo + hi) >> 1; if (t.all[mid].km < km) lo = mid + 1; else hi = mid; }
        var p = t.all[lo];
        guide.setAttribute("x1", px(p.km)); guide.setAttribute("x2", px(p.km));
        cursorItem.x = p.day.xs[p.i]; cursorItem.y = p.day.ys[p.i];
        cursor.style.display = "";
        cursor.style.setProperty("--day", p.day.color);
        setView(view);
        readout.textContent = "Day " + (p.day.n + 1) + " · mile " + miles(p.km).toFixed(1) +
          " · " + fmtFt(p.ele);
      }
      ps.addEventListener("pointermove", at);
      ps.addEventListener("pointerdown", at);
      ps.addEventListener("pointerleave", function () {
        cursor.style.display = "none";
        guide.setAttribute("x1", -10); guide.setAttribute("x2", -10);
      });

      /* One row per day. Click to zoom to that day. */
      var list = htmlEl("ol", "trip-days", cardTrip);
      t.days.forEach(function (day, n) {
        var li = htmlEl("li", "", list);
        var b = htmlEl("button", "trip-day", li);
        b.type = "button";
        b.setAttribute("aria-pressed", "false");
        var sw = htmlEl("span", "trip-day__swatch", b);
        sw.style.background = day.color;
        htmlEl("span", "trip-day__name", b, "Day " + (n + 1));
        htmlEl("span", "trip-day__stats", b, fmtMi(day.distKm, 1) + " · " + fmtFt(day.climbM));
        b.addEventListener("click", function () { focusDay(t, n); });
        if (day.info.note) htmlEl("p", "trip-day__note", li, day.info.note);
        if (day.info.photos && day.info.photos.length) fillPhotos(htmlEl("div", "map-card__photos trip-day__photos", li), day.info.photos);
      });
    }

    function closeCard() {
      clearTrip();
      resetCard();
      active = -1;
      card.hidden = true;
      pins.forEach(function (pin) { pin.el.classList.remove("is-active"); });
    }

    function positionCard() {
      if (card.hidden) return;
      if (activeTrip >= 0) {
        /* Trip cards sit at the side (or along the bottom on narrow maps). */
        card.style.left = card.style.top = "";
        card.classList.toggle("is-docked", cw < 640);
        card.classList.toggle("is-side", cw >= 640);
        return;
      }
      card.classList.remove("is-side");
      if (active < 0) return;
      if (cw < 520) { card.classList.add("is-docked"); card.style.left = card.style.top = ""; return; }
      card.classList.remove("is-docked");
      var s = toScreen(pins[active].x, pins[active].y);
      var bw = card.offsetWidth, bh = card.offsetHeight;
      var left = Math.min(cw - bw - edge(), Math.max(edge(), s[0] - bw / 2));
      var top = s[1] - bh - 20;
      if (top < 10) top = s[1] + 20;
      card.style.left = left + "px";
      card.style.top = top + "px";
    }

    /* ---------------------------------------------- dragging & zooming */

    var pointers = new Map();
    var moved = 0, downTarget = null;

    function local(e) {
      var r = host.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    }

    svg.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      stopAnim();
      var el = e.target.closest ? e.target : null;
      var photo = el && el.closest(".photo-pin");
      var tripPin = el && el.closest(".pin--trip, .route__hit");
      var pin = el && el.closest(".pin:not(.pin--trip)");
      downTarget = photo ? { photo: photo._photo }
        : tripPin ? { trip: +tripPin.getAttribute("data-t") }
        : pin ? { pin: +pin.getAttribute("data-i") } : null;
      moved = 0;
      pointers.set(e.pointerId, local(e));
      svg.setPointerCapture(e.pointerId);
    });

    svg.addEventListener("pointermove", function (e) {
      if (!pointers.has(e.pointerId)) return;
      var prev = pointers.get(e.pointerId), cur = local(e);
      if (pointers.size === 1) {
        var dx = cur[0] - prev[0], dy = cur[1] - prev[1];
        moved += Math.abs(dx) + Math.abs(dy);
        if (moved > 4) host.classList.add("is-dragging");
        setView({ cx: view.cx - dx * view.w / cw, cy: view.cy - dy * view.w / cw, w: view.w });
      } else if (pointers.size === 2) {
        var other;
        pointers.forEach(function (v, id) { if (id !== e.pointerId) other = v; });
        var d0 = Math.hypot(prev[0] - other[0], prev[1] - other[1]);
        var d1 = Math.hypot(cur[0] - other[0], cur[1] - other[1]);
        moved += 10;
        if (d0 > 0) zoomAt(d1 / d0, (cur[0] + other[0]) / 2, (cur[1] + other[1]) / 2);
      }
      pointers.set(e.pointerId, cur);
    });

    function endPointer(e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      if (pointers.size) return;
      host.classList.remove("is-dragging");
      if (moved <= 4 && e.type === "pointerup") {
        var d = downTarget;
        if (d && d.photo) openLightbox(d.photo);
        else if (d && d.trip != null) { if (d.trip !== activeTrip) selectTrip(d.trip); }
        else if (d && d.pin != null) select(d.pin, false);
        else closeCard();
      }
    }
    svg.addEventListener("pointerup", endPointer);
    svg.addEventListener("pointercancel", endPointer);

    host.addEventListener("wheel", function (e) {
      if (e.target.closest && e.target.closest(".map-card")) return;   // let the card scroll
      e.preventDefault();
      stopAnim();
      var dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      var at = local(e);
      zoomAt(Math.exp(-dy * 0.0018), at[0], at[1]);
    }, { passive: false });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !card.hidden && !lightbox.classList.contains("is-open")) closeCard();
    });

    /* Keep the view when the map changes size. */
    function measure() {
      var r = host.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      cw = r.width; ch = r.height;
      return true;
    }
    var first = true;
    function onResize() {
      if (!measure()) return;
      if (first) { first = false; setView(fitAll()); }
      else setView(view);
    }
    if ("ResizeObserver" in window) new ResizeObserver(onResize).observe(host);
    else window.addEventListener("resize", onResize);
    onResize();
    document.addEventListener("viewchange", onResize);
  }

  /* ----------------------------------------------------------- lightbox */

  var lightbox = htmlEl("div", "lightbox");
  lightbox.setAttribute("role", "dialog");
  lightbox.setAttribute("aria-label", "Photo");
  var lbImg = htmlEl("img", "", lightbox);
  var lbCap = htmlEl("p", "lightbox__cap", lightbox);
  document.body.appendChild(lightbox);
  var lastFocus = null;

  function openLightbox(ph) {
    lastFocus = document.activeElement;
    lbImg.src = ph.src; lbImg.alt = ph.caption || "";
    lbCap.textContent = ph.caption || "";
    lightbox.classList.add("is-open");
    lightbox.tabIndex = -1;
    lightbox.focus();
  }
  function closeLightbox() {
    lightbox.classList.remove("is-open");
    if (lastFocus) lastFocus.focus();
  }
  lightbox.addEventListener("click", closeLightbox);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && lightbox.classList.contains("is-open")) closeLightbox();
  });
})();
