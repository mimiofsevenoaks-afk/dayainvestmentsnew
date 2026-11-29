/* Daya retirement model: Monte Carlo simulation of how long retirement savings might last.
   Shared by the retirement simulator (home page) and the 360 Degree Personal Money Snapshot.
   Runs entirely in the visitor's browser; nothing is sent or stored. */
(function (root) {
  var RUNS = 5000;          // number of simulations
  var RETURN_SD = 0.02;     // investment return uncertainty: +/- 2 percentage points (1 standard deviation)
  var MAX_YEARS = 33;       // years simulated after retirement
  var MAX_AGE = 100;        // simulation stops at this age if reached sooner

  function normal() { // standard normal random number (Box-Muller)
    var u = 0, v = 0; while (u === 0) u = Math.random(); while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function quantile(sorted, p) { var i = (sorted.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo); }

  /* a: { age, retireAge, income, incomeGrowth, inflation, balance, saving, savingGrowth, returnRate, spend }
     Percentages are given as numbers (3 means 3%). Money is in pounds. */
  function simulate(a) {
    var N = a.retireAge - a.age;                       // years until retirement
    var H = Math.min(MAX_YEARS, MAX_AGE - a.retireAge); // years simulated after retirement
    var mu = a.returnRate / 100, inf = a.inflation / 100, sg = a.savingGrowth / 100;
    var T = N + H;
    var paths = []; for (var t = 0; t <= T; t++) paths.push(new Float64Array(RUNS));
    var lasted = new Float64Array(RUNS), potAtRet = new Float64Array(RUNS);
    for (var k = 0; k < RUNS; k++) {
      var bal = a.balance, c = a.saving; paths[0][k] = bal;
      for (var y = 0; y < N; y++) {                    // saving years
        bal = bal * (1 + mu + RETURN_SD * normal()) + c;
        c *= 1 + sg;
        paths[y + 1][k] = bal / Math.pow(1 + inf, y + 1);
      }
      potAtRet[k] = bal / Math.pow(1 + inf, N);
      var years = H;
      for (var j = 0; j < H; j++) {                    // retirement years: withdraw at start of year, then invest
        var need = a.spend * Math.pow(1 + inf, N + j);
        if (bal < need) { years = j + (need > 0 ? bal / need : 0); bal = 0; for (var z = j; z < H; z++) paths[N + z + 1][k] = 0; break; }
        bal = (bal - need) * (1 + mu + RETURN_SD * normal());
        paths[N + j + 1][k] = bal / Math.pow(1 + inf, N + j + 1);
      }
      lasted[k] = years;
    }
    var sortedLast = Array.prototype.slice.call(lasted).sort(function (x, y) { return x - y; });
    var full = 0; for (var q = 0; q < RUNS; q++) if (lasted[q] >= H) full++;
    var bands = paths.map(function (col) { var s = Array.prototype.slice.call(col).sort(function (x, y) { return x - y; }); return [quantile(s, .1), quantile(s, .5), quantile(s, .9)]; });
    var pot = Array.prototype.slice.call(potAtRet).sort(function (x, y) { return x - y; });
    var incomeAtRet = a.income * Math.pow(1 + a.incomeGrowth / 100, N) / Math.pow(1 + inf, N);
    return { N: N, H: H, full: full / RUNS, p50: quantile(sortedLast, .5), p10: quantile(sortedLast, .1), p90: quantile(sortedLast, .9),
             pot50: quantile(pot, .5), bands: bands, incomeAtRet: incomeAtRet };
  }

  root.DayaRetirement = { RUNS: RUNS, RETURN_SD: RETURN_SD, MAX_YEARS: MAX_YEARS, MAX_AGE: MAX_AGE, simulate: simulate };
})(typeof window !== 'undefined' ? window : this);
