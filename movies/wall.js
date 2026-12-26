/* Movies I like: the posters in index.html (#movies) as one collage.
   Some five-star posters are twice as big; the rest are the same size. The
   collage is a grid of poster-shaped cells (1 cell, or 2 x 2 for a big one),
   and every cell is filled, so there are no gaps and the bottom edge is
   straight. Posters go in the page's order (five stars, then four and a
   half, then four), each in the first space it fits.
   Without JavaScript the posters are a plain grid, all one size. */
(function () {
  "use strict";

  var wall = document.querySelector(".wall");
  var list = wall && wall.querySelector(".wall__posters");
  if (!list) return;
  var posters = Array.prototype.slice.call(list.children);
  var count = posters.length;
  var built = 0;                                  // the column count laid out last

  /* Columns: about one per 7rem of width, 4 on a phone, 3 on the smallest. */
  function columnsFor(width) {
    var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    if (width < 17.5 * rem) return 3;
    if (width < 32 * rem) return 4;
    return Math.max(5, Math.min(9, Math.round(width / (7.5 * rem))));
  }

  /* How many big posters: about one per column, and so that the cells fill
     whole rows (each big one takes 4 cells instead of 1). */
  function bigCount(n, most) {
    var best = -1;
    for (var b = 2; b <= most; b++) {
      if ((count + 3 * b) % n !== 0) continue;
      if (best < 0 || Math.abs(b - n) < Math.abs(best - n)) best = b;
    }
    return best;
  }

  /* Place every poster in the first free space it fits (row by row).
     Returns the spots, or null if any cell would be left empty. */
  function pack(n, big) {
    var rows = (count + 3 * big.length) / n;
    var used = [];
    for (var r = 0; r < rows; r++) used.push(new Array(n).fill(false));
    var spots = [];
    for (var i = 0; i < count; i++) {
      var s = big.indexOf(i) !== -1 ? 2 : 1, found = null;
      for (r = 0; r + s <= rows && !found; r++) {
        for (var c = 0; c + s <= n && !found; c++) {
          var free = true;
          for (var dr = 0; dr < s && free; dr++)
            for (var dc = 0; dc < s && free; dc++)
              if (used[r + dr][c + dc]) free = false;
          if (free) found = [r, c];
        }
      }
      if (!found) return null;
      for (dr = 0; dr < s; dr++)
        for (dc = 0; dc < s; dc++) used[found[0] + dr][found[1] + dc] = true;
      spots.push([found[0], found[1], s]);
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

  /* Choose which posters are big: five-star ones (the first few kept in
     the mix), spread out, not side by side, the collage complete. */
  function layout(n) {
    var top = posters.filter(function (p) { return p.getAttribute("data-stars") === "5"; }).length;
    var nBig = bigCount(n, Math.min(top, 12));
    if (nBig < 0) return null;
    var pool = top;                                     // only five-star posters are big
    var rand = seeded(n * 7919 + 17), bestSpots = null, bestScore = Infinity;
    for (var tryNo = 0; tryNo < 2000; tryNo++) {
      var big = [];
      if (tryNo % 2 === 0) big.push(0);                  // usually my favorite
      while (big.length < nBig) {
        var k = Math.floor(rand() * pool);
        if (big.indexOf(k) === -1) big.push(k);
      }
      var spots = pack(n, big);
      if (!spots) continue;
      /* Score: big posters touching each other, or all on one side, and
         posters far from their place in the order, all count against it. */
      var score = 0, left = 0, right = 0;
      for (var i = 0; i < count; i++) {
        var a = spots[i];
        score += Math.abs(a[0] * n + a[1] - i) * 0.05;
        if (a[2] !== 2) continue;
        if (a[1] === 0) left++;
        if (a[1] + 2 === n) right++;
        for (var j = i + 1; j < count; j++) {
          var b = spots[j];
          if (b[2] !== 2) continue;
          if (Math.abs(a[0] - b[0]) < 3 && Math.abs(a[1] - b[1]) < 3) score += 6;   // touching
          else if (Math.abs(a[0] - b[0]) < 2) score += 3;                           // same rows
        }
      }
      score += Math.abs(left - right) * 2;
      if (score < bestScore) { bestScore = score; bestSpots = spots; }
    }
    return bestSpots;
  }

  function place() {
    if (!wall.offsetWidth) return;                 // hidden: done when shown
    var n = columnsFor(wall.clientWidth);
    if (n === built) return;
    var spots = layout(n);
    if (!spots) return;                            // can't happen for 48; keep the plain grid
    built = n;
    list.style.setProperty("--cols", n);
    list.classList.add("is-packed");
    posters.forEach(function (p, i) {
      var s = spots[i];
      p.style.gridRow = (s[0] + 1) + " / span " + s[2];
      p.style.gridColumn = (s[1] + 1) + " / span " + s[2];
      p.classList.toggle("poster--big", s[2] === 2);
    });
  }

  document.addEventListener("viewchange", function (e) {
    if (e.detail === "movies") place();
  });
  window.addEventListener("resize", function () { built && place(); });
  place();
})();
