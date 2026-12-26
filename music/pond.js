/* The Music tab: my playlists as lily pads on Monet's water.

   - Each pad is a patch of one of Monet's water-lily paintings
     (images/pond/pad-<slug>.jpg); All of It is the biggest.
   - Picking a pad opens a card with Spotify's own player for it. If there's
     a photo for the playlist in images/playlists/<slug>.jpg, the card shows
     it; otherwise it shows the pad's painting.
   - Song counts: the numbers below are kept as a fallback. A GitHub job
     asks Spotify once a day and saves them on the "counts" branch
     (scripts/playlist-counts.mjs); the page reads the newest copy.
   The pond is only built the first time the tab is opened, so its pictures
   don't slow down the rest of the site. */
(function () {
  var LISTS = [
    { id: "153g3gLCsiqLtodPhYEoBZ", name: "Charlie and Them",  songs: 237, slug: "charlie-and-them" },
    { id: "07WBKAlwPfyONvQJipNNIG", name: "Pretty Haze",       songs: 150, slug: "pretty-haze" },
    { id: "7cPuIJfqPxOeFOcFZV6flz", name: "Whispers and Hiss", songs: 140, slug: "whispers-and-hiss" },
    { id: "2jNSrbPwSvML0n3xXataJq", name: "Big Basement",      songs: 124, slug: "big-basement" },
    { id: "4AjpCpDRNaKv4TKIsLPc47", name: "Chin",              songs: 123, slug: "chin" },
    { id: "4QCUgycK6jNNLJlxzbhklX", name: "Sunny",             songs: 118, slug: "sunny" },
    { id: "4r14eBEh5oehMJnc9ZoRww", name: "Doop",              songs: 99,  slug: "doop" }
  ];
  var ALL = { id: "4YEFV2gadrS6IrF8R30AgN", name: "All of It", songs: 874, slug: "all-of-it", all: true };
  var EVERY = [ALL].concat(LISTS);
  var COUNTS = [
    "https://raw.githubusercontent.com/eliaskrasny/personal_site/counts/playlists.json",
    "music/playlists.json"
  ];

  var pond = document.querySelector("[data-pond]");
  if (!pond) return;
  var NS = "http://www.w3.org/2000/svg";
  var tallQuery = window.matchMedia("(max-aspect-ratio: 4 / 5) and (max-width: 40rem)");   /* as in styles.css */
  var built = false, pads = [], ripples = null;

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function songs(n) { return n + " songs"; }
  function painting(p) { return 'url("images/pond/pad-' + p.slug + '.jpg")'; }
  function words(p) {
    return '<span class="pond__name">' + p.name + '</span> <span class="pond__count" data-count="' + p.id + '">' + songs(p.songs) + "</span>";
  }

  /* ---------------------------------------------------------------- pond */

  function padSize(pad, p) {
    var k = tallQuery.matches ? 1.4 : 1;           /* bigger on a phone */
    var size = (p.all ? 25 : 9 + Math.sqrt(p.songs / 237) * 8) * k;
    pad.style.setProperty("--size", size.toFixed(1) + "cqw");
  }

  /* Where the pads float (% across, % down), in the order of EVERY: All of
     It in the middle, the seven in a ring around it, with no pad (or its
     name) under another. */
  var WIDE = [[50, 50], [24, 22], [76, 21], [13, 56], [87, 56], [31, 81], [69, 81], [50, 12.5]];
  var TALL = [[50, 49], [25, 16], [75, 14], [17, 47], [83, 45], [25, 80], [75, 80], [50, 90]];
  /* Water lilies cut from Monet's The Japanese Footbridge, in the gaps:
     % across, % down, which one. */
  var LILIES_WIDE = [[33, 47, 1], [67, 41, 3], [50, 90, 2], [37, 7, 4], [92, 36, 5], [6, 36, 6]];
  var LILIES_TALL = [[50, 13, 1], [7, 32, 3], [90, 27, 2], [50, 70, 4], [9, 67, 5], [91, 65, 6]];
  var lilies = [];

  function build() {
    built = true;
    var list = document.querySelector(".pond__list");
    if (list) list.remove();
    pond.hidden = false;

    EVERY.forEach(function (p, i) {
      var pad = el("a", "pad" + (p.all ? " pad--all" : ""));
      pad.href = "https://open.spotify.com/playlist/" + p.id;
      pad.dataset.pad = p.id;
      pad.setAttribute("aria-label", p.name + ", " + songs(p.songs));
      pad.style.setProperty("--dur", (5 + (i * 1.7) % 4).toFixed(1) + "s");
      pad.style.setProperty("--delay", (-i * 1.1) + "s");
      pad.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        openCard(p, pad);
      });
      var leaf = el("span", "pad__leaf");
      var face = el("span", "pad__face");
      face.style.backgroundImage = painting(p);
      face.style.setProperty("--notch", (i * 47 % 360) + "deg");
      leaf.appendChild(face);
      pad.appendChild(leaf);
      pad.appendChild(el("span", "pad__label", words(p)));
      pond.appendChild(pad);
      pads.push(pad);
    });

    LILIES_WIDE.forEach(function (q, i) {
      var l = el("span", "pond__lily");
      l.style.backgroundImage = 'url("images/pond/lily-' + q[2] + '.png")';
      pond.appendChild(l);
      lilies.push(l);
    });

    ripples = document.createElementNS(NS, "svg");
    ripples.setAttribute("class", "pond__ripples");
    ripples.setAttribute("aria-hidden", "true");
    ripples.setAttribute("focusable", "false");
    pond.insertBefore(ripples, pond.children[1]);

    place();
    window.addEventListener("resize", place);
    if (tallQuery.addEventListener) tallQuery.addEventListener("change", place);
  }

  function place() {
    if (!built) return;
    var tall = tallQuery.matches;
    var spots = tall ? TALL : WIDE, flowers = tall ? LILIES_TALL : LILIES_WIDE;
    pads.forEach(function (pad, i) {
      pad.style.left = spots[i][0] + "%";
      pad.style.top = spots[i][1] + "%";
      padSize(pad, EVERY[i]);
    });
    lilies.forEach(function (l, i) {
      l.style.left = flowers[i][0] + "%";
      l.style.top = flowers[i][1] + "%";
    });
    requestAnimationFrame(drawRipples);
  }

  /* Ripples around some of the pads and in open water: rings of faint,
     broken brush strokes (the #brush filter), flattened like water seen at
     an angle. Drawn in the pond's own pixels, so redrawn when it resizes. */
  function drawRipples() {
    var W = pond.clientWidth, H = pond.clientHeight;
    if (!W || !H) return;                          /* tab not showing */
    ripples.setAttribute("viewBox", "0 0 " + W + " " + H);
    var o = pond.getBoundingClientRect();
    var sets = [];
    [0, 2, 5].forEach(function (i) {               /* around All of It and two others */
      var leaf = pads[i].firstChild.getBoundingClientRect();
      sets.push([leaf.left - o.left + leaf.width / 2, leaf.top - o.top + leaf.width * 0.6, leaf.width * 0.7]);
    });
    sets.push([W * 0.72, H * 0.6, W * 0.05], [W * 0.3, H * 0.62, W * 0.04]);   /* open water */
    var g = '<g filter="url(#pond-brush)">';
    sets.forEach(function (c, n) {
      for (var k = 0; k < 3; k++) {
        var rx = c[2] * (1 + k * 0.22), ry = rx * 0.38;
        g += '<ellipse class="' + (k % 2 ? "dark" : "light") + '" cx="' + c[0].toFixed(1) + '" cy="' + (c[1] + k * 2).toFixed(1) +
             '" rx="' + rx.toFixed(1) + '" ry="' + ry.toFixed(1) + '" style="--dur:' + (10 + n * 1.3 + k).toFixed(1) +
             's;--delay:-' + (k * 2.4 + n).toFixed(1) + 's"/>';
      }
    });
    ripples.innerHTML = g + "</g>";
  }

  /* Painted edges: a brushy outline and soft shadow for the pads, and
     broken brush strokes for the ripples. */
  var defs = document.createElementNS(NS, "svg");
  defs.setAttribute("width", "0");
  defs.setAttribute("height", "0");
  defs.setAttribute("aria-hidden", "true");
  defs.setAttribute("focusable", "false");
  defs.style.position = "absolute";
  defs.innerHTML =
    '<filter id="pond-edge" x="-10%" y="-10%" width="120%" height="125%">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="4" result="n"/>' +
      '<feDisplacementMap in="SourceAlpha" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" result="edge"/>' +
      '<feComposite in="SourceGraphic" in2="edge" operator="in" result="cut"/>' +
      '<feDropShadow in="cut" dx="0" dy="3" stdDeviation="4" flood-color="#1e3228" flood-opacity="0.28"/>' +
    "</filter>" +
    '<filter id="pond-brush" x="-20%" y="-60%" width="140%" height="220%">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.018 0.05" numOctaves="2" seed="9" result="warp"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="warp" scale="12" xChannelSelector="R" yChannelSelector="G" result="wob"/>' +
      '<feTurbulence type="turbulence" baseFrequency="0.22 0.8" numOctaves="1" seed="3" result="grain"/>' +
      '<feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 3 -0.5" result="dabs"/>' +
      '<feComposite in="wob" in2="dabs" operator="in" result="broken"/>' +
      '<feGaussianBlur in="broken" stdDeviation="0.9"/>' +
    "</filter>";

  /* ---------------------------------------------------------------- card */

  /* A playlist, opened: a card in the middle of the screen with Spotify's
     player. It doesn't cover the whole screen (on iPhones a full-screen
     layer turns the clock and search bar a flat color); tap outside it, the
     ×, or press Esc to close it. Computers also get a light shade. */
  var shade = el("div", "sheet-shade");
  var card = el("div", "sheet");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "false");
  card.setAttribute("aria-labelledby", "sheet-title");
  card.innerHTML =
    '<button class="sheet__close" type="button" aria-label="Close">×</button>' +
    '<div class="sheet__top">' +
      '<span class="sheet__cover"><img alt=""></span>' +
      "<div>" +
        '<h2 class="sheet__title" id="sheet-title"></h2>' +
        '<p class="sheet__what"></p>' +
        '<a class="sheet__link go" target="_blank" rel="noopener">Open in Spotify <span class="go__arrow go__arrow--out" aria-hidden="true"></span></a>' +
      "</div>" +
    "</div>" +
    '<div class="sheet__player"></div>';
  var cardImg = card.querySelector(".sheet__cover img");
  cardImg.addEventListener("error", function () { cardImg.hidden = true; });
  cardImg.addEventListener("load", function () { cardImg.hidden = false; });
  var lastFocus = null, closing = 0;

  function isOpen() { return card.classList.contains("is-open"); }

  function openCard(p, from) {
    clearTimeout(closing);
    lastFocus = from || document.activeElement;
    card.querySelector(".sheet__cover").style.backgroundImage = painting(p);
    cardImg.hidden = true;
    cardImg.src = "images/playlists/" + p.slug + ".jpg";
    card.querySelector(".sheet__title").textContent = p.name;
    card.querySelector(".sheet__what").textContent = songs(p.songs) + (p.all ? ", every playlist together" : "");
    card.querySelector(".sheet__link").href = "https://open.spotify.com/playlist/" + p.id;
    card.querySelector(".sheet__player").innerHTML =
      '<iframe title="' + p.name + ' on Spotify" src="https://open.spotify.com/embed/playlist/' + p.id +
      '?utm_source=generator" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>';
    card.scrollTop = 0;
    card.classList.add("is-open");
    shade.classList.add("is-open");
    card.querySelector(".sheet__close").focus({ preventScroll: true });
  }

  function closeCard(keepFocus) {
    if (!isOpen()) return;
    card.classList.remove("is-open");
    shade.classList.remove("is-open");
    /* Take the player away once the card has faded, so the music stops. */
    closing = setTimeout(function () {
      card.querySelector(".sheet__player").innerHTML = "";
      cardImg.removeAttribute("src");
    }, 300);
    if (!keepFocus && lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }

  card.querySelector(".sheet__close").addEventListener("click", function () { closeCard(); });
  /* A tap anywhere outside the card closes it (a tap on another pad opens
     that one instead). */
  document.addEventListener("click", function (e) {
    if (!isOpen() || !e.target.closest) return;
    if (e.target.closest(".sheet") || e.target.closest(".pad")) return;
    closeCard(true);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen()) closeCard();
  });

  /* ---------------------------------------------------------- song counts */

  function applyCounts(data) {
    var changed = false;
    EVERY.forEach(function (p) {
      var got = data && data.playlists && data.playlists[p.id];
      if (!got || typeof got.songs !== "number" || got.songs === p.songs) return;
      p.songs = got.songs;
      changed = true;
      document.querySelectorAll('[data-count="' + p.id + '"]').forEach(function (e) { e.textContent = songs(p.songs); });
      document.querySelectorAll('[data-pad="' + p.id + '"]').forEach(function (pad) {
        pad.setAttribute("aria-label", p.name + ", " + songs(p.songs));
      });
    });
    if (changed) place();
  }
  function fetchCounts(sources) {
    var url = sources.shift();
    if (!url || !window.fetch) return;
    fetch(url, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(applyCounts)
      .catch(function () { fetchCounts(sources); });
  }

  /* ---------------------------------------------------------------- start */

  function show() {
    if (!built) {
      document.body.appendChild(defs);
      document.body.appendChild(shade);
      document.body.appendChild(card);
      build();
      fetchCounts(COUNTS.slice());
    } else {
      place();
    }
  }
  function onView(id) {
    if (id === "music") show();
    else closeCard(true);
  }
  document.addEventListener("viewchange", function (e) { onView(e.detail); });
  if (document.body.getAttribute("data-view") === "music") show();
})();
