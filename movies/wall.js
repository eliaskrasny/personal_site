/* Movies I like: the posters in index.html (#movies) as one collage.
   The collage is a grid of poster-shaped cells. A poster covers 3 x 3,
   2 x 2 or 1 cell, by my rating:
     five stars        the biggest: 3 x 3 or 2 x 2
     four and a half   2 x 2 or 1
     four              1
   so the posters get smaller from the top down, with a mix of sizes
   throughout. They go in the page's order, each in the first space it fits,
   and every cell is filled: no gaps, and a straight bottom edge.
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
  var built = 0;                                   // the column count laid out last

  /* Columns: a cell about 6.5rem wide; 5 on a phone, 4 or 3 on the smallest. */
  function columnsFor(width) {
    var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    if (width < 15.5 * rem) return 3;
    if (width < 18.5 * rem) return 4;
    if (width < 26 * rem) return 5;
    return Math.max(6, Math.min(11, Math.round(width / (6.5 * rem))));
  }

  /* The sizes a poster may have, biggest first. */
  function sizesFor(s, n) {
    var tier = best - s;                           // 0 = five stars, 0.5, 1
    if (n <= 3) return tier === 0 ? [2, 1] : [1];
    if (n === 4) return tier === 0 ? [2] : tier === 0.5 ? [2, 1] : [1];
    return tier === 0 ? [3, 2] : tier === 0.5 ? [2, 1] : [1];
  }

  /* Place each poster in the first free space it fits (row by row).
     Returns [row, column, size] for each, or null if they don't fill the
     grid exactly. */
  function pack(n, size, rows) {
    var used = new Uint8Array(rows * n), first = 0, spots = new Array(count);
    for (var i = 0; i < count; i++) {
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

  /* Try many mixes of sizes; keep the one that fills the grid and reads
     best: lower-rated posters never above higher-rated ones, posters near
     their place in the order, and big ones not all side by side. */
  function search(n) {
    var options = stars.map(function (s) { return sizesFor(s, n); });
    var rand = seeded(n * 7919 + 17), bestSpots = null, bestScore = Infinity;
    for (var tryNo = 0; tryNo < 5000; tryNo++) {
      var size = options.map(function (o, i) {
        if (o.length === 1) return o[0];
        if (i === 0 && tryNo % 2 === 0) return o[0];    // usually my favorite biggest
        return rand() < (o[0] === 3 ? 0.4 : o[0] === 2 && o[1] === 1 && stars[i] === best ? 0.75 : 0.3) ? o[0] : o[1];
      });
      var area = 0;
      for (var i = 0; i < count; i++) area += size[i] * size[i];
      if (area % n) continue;
      var spots = pack(n, size, area / n);
      if (!spots) continue;
      var score = 0;
      for (i = 0; i < count; i++) {
        var a = spots[i];
        score += Math.abs(a[0] * n + a[1] - i) * 0.02;
        for (var j = i + 1; j < count; j++) {
          var b = spots[j];
          if (stars[i] > stars[j] && b[0] + b[2] <= a[0]) score += 8;   // a worse one above a better one
          if (a[2] > 1 && b[2] === a[2] && a[0] === b[0] && Math.abs(a[1] - b[1]) === a[2]) score += 1.5;
        }
      }
      if (score < bestScore) { bestScore = score; bestSpots = spots; }
    }
    return bestSpots;
  }

  /* The search takes a moment on a phone, so its answers for this list of
     ratings are kept here, one digit per poster (its size) for each column
     count. If the list changes they no longer match, and the page searches
     instead. (To refresh them: scripts/movie-wall-sizes.mjs.) */
  var SAVED = {
    ratings: "5 5 5 5 5 5 5 5 5 5 5 5 5 5 5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4.5 4 4 4 4 4 4 4 4 4 4 4 4",
    sizes: {
      3: "121211122111211111111111111111111111111111111111",
      4: "222222222222222111111111111111111211111111111111",
      5: "332223322322232111111111111121221121111111111111",
      6: "332222222222232111111111112112121121111111111111",
      7: "232232222232222211112111121211111212111111111111",
      8: "332222222223322111211121111111212121111111111111",
      9: "223222322222232121212221212122111111111111111111",
      10: "323322323222233121111111121121121111111111111111",
      11: "232222222322222211121112111111211212111111111111"
    }
  };
  function layout(n) {
    var saved = SAVED.ratings === stars.join(" ") && SAVED.sizes[n];
    if (saved) {
      var size = saved.split("").map(Number), area = 0;
      for (var i = 0; i < count; i++) area += size[i] * size[i];
      var spots = area % n ? null : pack(n, size, area / n);
      if (spots) return spots;
    }
    return search(n);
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
  }

  document.addEventListener("viewchange", function (e) {
    if (e.detail === "movies") place();
  });
  window.addEventListener("resize", function () { if (built) place(); });
  place();
})();
