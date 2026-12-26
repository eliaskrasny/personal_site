/* Movies I like: the posters in index.html (#movies) as one collage.
   The collage is a grid of poster-shaped cells. A poster covers 3 x 3,
   2 x 2 or 1 cell, and the big ones are spread evenly from the top of the
   collage to the bottom. Every cell is filled: no gaps, and a straight
   bottom edge.
   Which movie goes where (index.html says, on each poster):
   - data-size="3", my favorites: the biggest spaces (3 x 3);
   - data-size="2": a medium space (2 x 2), whatever the rating;
   - the other big spaces get my five-star movies, then four-and-a-half-
     star ones if there are more big spaces than that;
   - the small spaces get the rest.
   Each kind of space, from the top down, gets its movies in the page's
   order.
   Without JavaScript the posters are a plain grid, all one size. */
(function () {
  "use strict";

  var wall = document.querySelector(".wall");
  var list = wall && wall.querySelector(".wall__posters");
  if (!list) return;
  var posters = Array.prototype.slice.call(list.children);
  var count = posters.length;
  var stars = posters.map(function (p) { return parseFloat(p.getAttribute("data-stars")) || 0; });
  var best = Math.max.apply(null, stars);
  var want = posters.map(function (p) { return parseInt(p.getAttribute("data-size"), 10) || 0; });
  var favs = want.filter(function (w) { return w === 3; }).length;
  var mids = want.filter(function (w) { return w === 2; }).length;
  var built = 0;                                   // the column count laid out last

  /* Columns: a cell about 6.5rem wide; 5 on a phone, 4 or 3 on the smallest. */
  function columnsFor(width) {
    var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    if (width < 15.5 * rem) return 3;
    if (width < 18.5 * rem) return 4;
    if (width < 26 * rem) return 5;
    return Math.max(6, Math.min(11, Math.round(width / (6.5 * rem))));
  }

  /* About how many 3 x 3 and 2 x 2 spaces for a number of columns. Only
     movies rated five or four and a half may be big (data-size="1": never). */
  function bigTargets(n) {
    var room = stars.filter(function (s, i) { return (s >= best - 0.5 && want[i] !== 1) || want[i] >= 2; }).length;
    var huge = n >= 5 ? Math.max(favs, Math.round(n * 0.6)) : n === 3 ? 2 : 0;   // 3 columns: 3 x 3 is the full width
    var big = n >= 5 ? Math.round(n * 1.2) : n === 4 ? 13 : 8;
    big = Math.max(big, mids + (n >= 5 ? 0 : favs));
    return { huge: huge, big: Math.min(big, room - huge) };
  }

  /* Place the spaces, in order, each in the first free spot it fits (row
     by row). Returns [row, column, size] for each, or null if they don't
     fill the grid exactly. */
  function pack(n, size, rows) {
    var used = new Uint8Array(rows * n), first = 0, spots = new Array(size.length);
    for (var i = 0; i < size.length; i++) {
      var s = size[i], found = -1;
      while (first < used.length && used[first]) first++;
      for (var at = first; at < used.length && found < 0; at++) {
        var r = (at / n) | 0, c = at % n;
        if (used[at] || c + s > n || r + s > rows) continue;
        var free = true;
        for (var dr = 0; dr < s && free; dr++)
          for (var dc = 0; dc < s && free; dc++)
            if (used[at + dr * n + dc]) free = false;
        if (free) found = at;
      }
      if (found < 0) return null;
      for (dr = 0; dr < s; dr++)
        for (dc = 0; dc < s; dc++) used[found + dr * n + dc] = 1;
      spots[i] = [(found / n) | 0, found % n, s];
    }
    return spots;
  }

  /* A small, fixed random sequence, so the layout is the same every visit. */
  function seeded(seed) {
    return function () {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
  }

  /* Try many arrangements of big and small spaces; keep the one that fills
     the grid with the big ones most evenly spread, top to bottom and side
     to side, and not touching each other. Returns the sizes, in order. */
  function search(n) {
    var t = bigTargets(n), rand = seeded(n * 7919 + 17);
    var bestSizes = null, bestScore = Infinity;
    for (var tryNo = 0; tryNo < 4000; tryNo++) {
      var huge = Math.max(n >= 5 ? favs : 0, t.huge + Math.floor(rand() * 5) - 2);
      var big = Math.max(mids + (n >= 5 ? 0 : favs), t.big + Math.floor(rand() * 11) - 5);
      if (n === 4) huge = 0;
      var bigs = huge + big;
      if (bigs < 1 || bigs > t.huge + t.big + 4) continue;
      if ((count + 8 * huge + 3 * big) % n) continue;
      /* One big space in each equal stretch of the order, at a random spot
         in it; which are 3 x 3 is random too. */
      var size = new Array(count).fill(1), kinds = [];
      for (var k = 0; k < bigs; k++) kinds.push(k < huge ? 3 : 2);
      for (k = kinds.length - 1; k > 0; k--) {
        var j = Math.floor(rand() * (k + 1)), x = kinds[k]; kinds[k] = kinds[j]; kinds[j] = x;
      }
      if (tryNo % 2 === 0 && n >= 5) {              // usually start with a 3 x 3
        var h = kinds.indexOf(3);
        if (h > 0) { kinds[h] = kinds[0]; kinds[0] = 3; }
      }
      for (k = 0; k < bigs; k++) {
        var from = Math.floor(k * count / bigs), to = Math.floor((k + 1) * count / bigs);
        var at = k === 0 && tryNo % 2 === 0 ? 0 : from + Math.floor(rand() * (to - from));
        size[at] = kinds[k];
      }
      var area = 0;
      for (var i = 0; i < count; i++) area += size[i] * size[i];
      var rows = area / n;
      var spots = pack(n, size, rows);
      if (!spots) continue;
      var score = scoreOf(spots, n, rows) + Math.abs(huge - t.huge) * 2.5 + Math.abs(big - t.big) * 1.5;
      if (score < bestScore) { bestScore = score; bestSizes = size; }
    }
    return bestSizes;
  }

  function scoreOf(spots, n, rows) {
    /* How much of each row big posters cover: as even as possible down the
       page, in windows of three rows (and the bottom rows count too). */
    var cover = new Array(rows).fill(0), left = 0, right = 0, score = 0;
    spots.forEach(function (s) {
      if (s[2] < 2) return;
      for (var r = s[0]; r < s[0] + s[2]; r++) cover[r] += s[2];
      if (s[1] === 0) left++;
      if (s[1] + s[2] === n) right++;
    });
    var total = cover.reduce(function (a, b) { return a + b; }, 0), mean = total / rows;
    var spread = 0, windows = 0;
    for (var r = 0; r + 3 <= rows; r++, windows++) {
      var w = (cover[r] + cover[r + 1] + cover[r + 2]) / 3;
      spread += Math.pow((w - mean) / (mean || 1), 2);
    }
    score += spread / (windows || 1) * 25;
    score += Math.abs(left - right) * 0.8;
    /* ...and the biggest ones on both halves alike. */
    var halves = 0;
    spots.forEach(function (s) { if (s[2] === 3) halves += s[1] + 1.5 < n / 2 ? 1 : s[1] + 1.5 > n / 2 ? -1 : 0; });
    score += Math.abs(halves) * 0.8;
    /* Big posters touching side by side or one on top of another. */
    for (var i = 0; i < spots.length; i++) {
      var a = spots[i];
      if (a[2] < 2) continue;
      for (var j = i + 1; j < spots.length; j++) {
        var b = spots[j];
        if (b[2] < 2) continue;
        var sideBySide = a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && (a[1] + a[2] === b[1] || b[1] + b[2] === a[1]);
        var stacked = a[1] < b[1] + b[2] && b[1] < a[1] + a[2] && (a[0] + a[2] === b[0] || b[0] + b[2] === a[0]);
        if (sideBySide || stacked) score += a[2] === 3 && b[2] === 3 ? 5 : 1.2;
        /* The biggest ones in the same rows make a band, and close by
           (a row or column apart) a clump: spread them out. */
        if (a[2] === 3 && b[2] === 3) {
          var rowGap = Math.max(a[0], b[0]) - Math.min(a[0], b[0]) - 3;
          var colGap = Math.max(a[1], b[1]) - Math.min(a[1], b[1]) - 3;
          score += Math.max(0, -rowGap) * 0.8;
          if (rowGap <= 1 && colGap <= 1) score += 2;
        }
      }
    }
    return score;
  }

  /* The sizes the search finds, kept here for this list of ratings (it
     takes a moment on a phone): one digit per space, in the order they're
     placed, for each column count. If the list changes they no longer
     match, and the page searches instead. To refresh them, run
     scripts/movie-wall-sizes.mjs. */
  var SAVED = {
    ratings: "5 5 5 5 5 5 5 5 5 5 5 5 5 5 5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4 4 4 4 4 4 4 4 4 / 3033300000000020000000000000000000001000000200",
    sizes: {
      3: "3112111111211111121111121111121112111111211111",
      4: "2111111212111111121211111112121111111212112111",
      5: "3111111111211131112111211131111211111111131111",
      6: "3121111111311211111111112311111221111111113211",
      7: "3112111112112213111113111122111112111112311211",
      8: "3111221111111113211111312111121111111132111111",
      9: "3121211111311112111311111212111111111113212111",
      10: "3131211111211211311131111112121111112312121111",
      11: "3231211111121211131111121121111113121111321111"
    }
  };

  /* What the saved sizes were worked out for: the ratings and sizes asked for. */
  function signature() {
    return stars.join(" ") + " / " + want.join("");
  }

  /* Spaces and movies (see the top of this file). */
  function layout(n) {
    var saved = SAVED.ratings === signature() && SAVED.sizes[n];
    var size = saved ? saved.split("").map(Number) : search(n);
    if (!size || size.length !== count) return null;
    var area = 0;
    for (var i = 0; i < count; i++) area += size[i] * size[i];
    var spots = area % n ? null : pack(n, size, area / n);
    if (!spots) return null;
    var order = spots.map(function (s, i) { return i; }).sort(function (a, b) {
      return spots[a][0] - spots[b][0] || spots[a][1] - spots[b][1];
    });
    var all = posters.map(function (p, i) { return i; });
    var taken = new Array(count).fill(false);
    /* The first `room` movies from these lists, in the page's order. */
    function pick(lists, room) {
      var got = [];
      lists.forEach(function (l) {
        l.forEach(function (i) { if (got.length < room && !taken[i]) { taken[i] = true; got.push(i); } });
      });
      return got.sort(function (a, b) { return a - b; });
    }
    function where(test) { return all.filter(test); }
    var spaces = { 3: [], 2: [], 1: [] };
    order.forEach(function (k) { spaces[spots[k][2]].push(k); });
    var top = function (i) { return stars[i] === best && !want[i]; };
    var good = function (i) { return stars[i] >= best - 0.5 && !want[i]; };
    var movies = {
      3: pick([where(function (i) { return want[i] === 3; }), where(top), where(good)], spaces[3].length),
      2: pick([where(function (i) { return want[i] >= 2; }), where(top), where(good),
               where(function (i) { return want[i] !== 1; })], spaces[2].length),
      1: pick([all], spaces[1].length)
    };
    var place = new Array(count);
    [3, 2, 1].forEach(function (s) {
      spaces[s].forEach(function (k, j) { place[movies[s][j]] = spots[k]; });
    });
    return place;
  }

  function place() {
    if (!wall.offsetWidth) return;                 // hidden: done when shown
    var n = columnsFor(wall.clientWidth);
    if (n === built) return;
    var spots = layout(n);
    if (!spots) return;                            // keep the plain grid
    built = n;
    list.style.setProperty("--cols", n);
    list.classList.add("is-packed");
    posters.forEach(function (p, i) {
      var s = spots[i];
      p.style.gridRow = (s[0] + 1) + " / span " + s[2];
      p.style.gridColumn = (s[1] + 1) + " / span " + s[2];
      p.classList.toggle("poster--big", s[2] > 1);
    });
    /* Tell each picture how wide it is shown, so a small one loads the
       300px poster and a big one (or any on a sharp screen) the 600px one. */
    var cell = (list.clientWidth - (n - 1) * (parseFloat(getComputedStyle(list).columnGap) || 0)) / n;
    posters.forEach(function (p, i) {
      var img = p.querySelector("img"), s = spots[i];
      if (img) img.sizes = Math.ceil(cell * s[2] + (s[2] - 1) * 8) + "px";
    });
  }

  document.addEventListener("viewchange", function (e) {
    if (e.detail === "movies") place();
  });
  window.addEventListener("resize", function () { if (built) place(); });
  place();
})();
