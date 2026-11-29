/* Builds the "Your 360 Degree Personal Money Snapshot" PDF entirely in the browser with jsPDF.
   Nothing is uploaded: the finished file is handed straight to the visitor's device. */
(function (root) {
  var FILE_NAME = 'Your_360_Degree_Personal_Money_Snapshot.PDF';
  var FILE_SUFFIX = '360_Degree_Personal_Money_Snapshot.PDF';
  /* "Sam" -> "Sam_360_Degree_Personal_Money_Snapshot.PDF". Names with anything other than the letters A-Z
     (spaces, hyphens, apostrophes, accents, digits, symbols) fall back to the standard file name. */
  function fileNameFor(firstName) {
    var nm = String(firstName || '').trim();
    return /^[A-Za-z]{1,40}$/.test(nm) ? nm + '_' + FILE_SUFFIX : FILE_NAME;
  }
  var FONT_FILES = [
    ['Inter-Regular.ttf', 'Inter', 'normal'],
    ['Inter-SemiBold.ttf', 'Inter', 'bold'],
    ['SourceSerif4-Bold.ttf', 'SourceSerif', 'bold']
  ];
  var C = { ink: '#1f1a2e', heading: '#2a1d4a', brand: '#3b2a66', muted: '#565070', line: '#e6e1f0', strong: '#c9bfe0', tint: '#f4f0fc', card: '#ddd5ee', onBrand: '#e6def7' };

  var fontCache = null;
  function toBase64(buf) {
    var bytes = new Uint8Array(buf), out = '', chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    return btoa(out);
  }
  /* Fetches the brand fonts from this website (no personal data is sent). */
  function loadFonts(baseUrl) {
    if (fontCache) return Promise.resolve(fontCache);
    return Promise.all(FONT_FILES.map(function (f) {
      return fetch(baseUrl + f[0]).then(function (r) { if (!r.ok) throw new Error('font ' + r.status); return r.arrayBuffer(); })
        .then(function (b) { return { file: f[0], family: f[1], style: f[2], data: toBase64(b) }; });
    })).then(function (list) { fontCache = list; return list; });
  }

  /* report: see buildReport() in money-snapshot.js. fonts: result of loadFonts(), or null for built-in fonts. */
  function build(JsPDF, report, fonts) {
    var doc = new JsPDF({ unit: 'mm', format: 'a4', compress: true });
    var custom = !!(fonts && fonts.length);
    if (custom) fonts.forEach(function (f) { doc.addFileToVFS(f.file, f.data); doc.addFont(f.file, f.family, f.style); });
    var SANS = custom ? 'Inter' : 'helvetica', SERIF = custom ? 'SourceSerif' : 'times';
    // Built-in PDF fonts cannot draw a true minus sign.
    var T = function (s) { s = String(s); return custom ? s : s.replace(/−/g, '-'); };

    var PW = 210, PH = 297, M = 13, W = PW - 2 * M;
    var FOOT_TOP = PH - 34; // content must stay above this line
    var y = 0, page = 1;

    function font(face, style, size, color) { doc.setFont(face, style); doc.setFontSize(size); doc.setTextColor(color || C.ink); }
    function text(s, x, yy, opts) { doc.text(T(s), x, yy, opts || {}); }
    function width(s) { return doc.getTextWidth(T(s)); }
    function hline(x1, x2, yy, color, w) { doc.setDrawColor(color); doc.setLineWidth(w || 0.2); doc.line(x1, yy, x2, yy); }
    function fit(s, maxW, face, style, size, min) { // shrink a single line of text to fit
      var sz = size; font(face, style, sz); while (sz > (min || 8) && width(s) > maxW) { sz -= 0.5; doc.setFontSize(sz); } return sz;
    }

    function header(first) {
      font(SERIF, 'bold', first ? 15 : 12, C.heading);
      text('Daya Investments', M, first ? 19 : 15);
      font(SANS, 'normal', 8.5, C.muted);
      text('Prepared ' + report.dateText, PW - M, first ? 13.5 : 11, { align: 'right' });
      text(report.preparedFor, PW - M, first ? 18 : 15.5, { align: 'right' });
      doc.setDrawColor(C.brand); doc.setLineWidth(first ? 0.8 : 0.5);
      doc.line(M, first ? 23 : 19, PW - M, first ? 23 : 19);
      y = first ? 23 : 27;
    }
    function ensure(h) { if (y + h > FOOT_TOP) { doc.addPage(); page += 1; header(false); } }

    /* Wraps a paragraph made of {t, b} segments (b = bold). Returns the lines without drawing. */
    function layoutRich(segs, maxW, size) {
      var words = [];
      segs.forEach(function (sg) { String(sg.t).split(/(\s+)/).forEach(function (w) { if (w) words.push({ t: w, b: !!sg.b }); }); });
      var lines = [[]], lineW = 0;
      words.forEach(function (w) {
        font(SANS, w.b ? 'bold' : 'normal', size);
        var ww = width(w.t), space = /^\s+$/.test(w.t);
        if (!space && lineW + ww > maxW && lines[lines.length - 1].length) {
          var cur = lines[lines.length - 1]; while (cur.length && /^\s+$/.test(cur[cur.length - 1].t)) cur.pop();
          lines.push([]); lineW = 0;
        }
        if (space && !lines[lines.length - 1].length) return;
        lines[lines.length - 1].push({ t: w.t, b: w.b, w: ww }); lineW += ww;
      });
      return lines;
    }
    function drawRich(lines, x, yy, size, lh, color) {
      lines.forEach(function (ln, i) {
        var cx = x;
        ln.forEach(function (w) { font(SANS, w.b ? 'bold' : 'normal', size, color); text(w.t, cx, yy + i * lh); cx += w.w; });
      });
    }
    function paragraph(segs, size, lh, color) {
      var lines = layoutRich(segs, W, size);
      ensure(lines.length * lh + 2);
      drawRich(lines, M, y + size * 0.3528 + 0.6, size, lh, color || C.ink);
      y += lines.length * lh + 1;
    }
    function heading(s, keepWith) { ensure(10 + (keepWith || 6)); font(SERIF, 'bold', 12.5, C.heading); text(s, M, y + 6.5); y += 10; }

    function money(v) { return v >= 1e6 ? '£' + (Math.round(v / 1e5) / 10).toLocaleString('en-GB') + 'm' : '£' + Math.round(v / 1e3).toLocaleString('en-GB') + 'k'; }
    /* Closed or open path through absolute points, drawn with jsPDF's relative-segment lines(). */
    function path(pts, style, closed) {
      var segs = []; for (var i = 1; i < pts.length; i++) segs.push([pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]]);
      doc.lines(segs, pts[0][0], pts[0][1], [1, 1], style, !!closed);
    }

    /* Monte Carlo chart: projected savings by age in today's money, middle result and 10th-90th percentile band. */
    function mcChart(ch, top, height) {
      var x0 = M, w = W, plotL = x0 + 15, plotR = x0 + w - 4, plotT = top + 11, plotB = top + height - 10;
      var n = ch.bands.length - 1, max = 0;
      ch.bands.forEach(function (b) { if (b[2] > max) max = b[2]; }); if (max <= 0) max = 1;
      var step = Math.pow(10, Math.floor(Math.log10(max))), nice = Math.ceil(max / step) * step;
      var X = function (i) { return plotL + (plotR - plotL) * (n ? i / n : 0); };
      var Y = function (v) { return plotT + (plotB - plotT) * (1 - Math.max(0, v) / nice); };

      doc.setDrawColor(C.card); doc.setLineWidth(0.25); doc.roundedRect(x0, top, w, height, 1.8, 1.8, 'S');
      font(SANS, 'bold', 8.8, C.heading); text('How your retirement savings could change', x0 + 4, top + 5.6);
      font(SANS, 'normal', 7.4, C.muted); text(ch.runs.toLocaleString('en-GB') + ' simulations · savings by age, in today\'s money', x0 + w - 4, top + 5.6, { align: 'right' });

      // Grid and value labels
      for (var g = 0; g <= 4; g++) {
        var val = nice * g / 4, gy = Y(val);
        hline(plotL, plotR, gy, g === 0 ? C.strong : '#ece5f9', g === 0 ? 0.3 : 0.2);
        font(SANS, 'normal', 7, C.muted); text(money(val), plotL - 2, gy + 1.1, { align: 'right' });
      }
      // Range band (poor to good returns)
      var upper = ch.bands.map(function (b, i) { return [X(i), Y(b[2])]; });
      var lower = ch.bands.map(function (b, i) { return [X(i), Y(b[0])]; }).reverse();
      doc.setFillColor('#e6dcf8'); path(upper.concat(lower), 'F', true);
      // Typical (median) result
      doc.setDrawColor('#5b3fa0'); doc.setLineWidth(0.7); doc.setLineJoin('round');
      path(ch.bands.map(function (b, i) { return [X(i), Y(b[1])]; }), 'S', false);
      // Retirement marker
      var rx = X(ch.N);
      doc.setDrawColor(C.brand); doc.setLineWidth(0.3); doc.setLineDashPattern([1.2, 1.2], 0);
      doc.line(rx, plotT - 1, rx, plotB); doc.setLineDashPattern([], 0);
      font(SANS, 'bold', 7, C.brand);
      var lbl = 'Retire at ' + ch.retireAge, lw = width(lbl);
      text(lbl, rx + 1.5 + lw > plotR ? rx - 1.5 : rx + 1.5, plotT + 2, rx + 1.5 + lw > plotR ? { align: 'right' } : {});
      // Age axis
      var every = n > 40 ? 10 : 5;
      font(SANS, 'normal', 7, C.muted);
      for (var i = 0; i <= n; i++) {
        var ag = ch.startAge + i;
        if (i === 0 || (ag % every === 0 && i > 1.5 * n / 40)) text(String(ag), X(i), plotB + 4, { align: 'center' });
      }
      text('Age', (plotL + plotR) / 2, plotB + 8, { align: 'center' });
    }

    function retirementSection(ret) {
      var lh = 5.1, segLines = layoutRich(ret.segs, W, 9.5);
      heading('Retirement (from the simulator)', segLines.length * lh + 2);
      paragraph(ret.segs, 9.5, lh, '#3d3657');
      y += 2;

      // Result tiles
      var gap = 3, tw = (W - gap * 3) / 4;
      font(SANS, 'normal', 7.6);
      var tl = ret.tiles.map(function (t) { return doc.splitTextToSize(T(t.label), tw - 6); });
      var th = 11 + Math.max.apply(null, tl.map(function (l) { return l.length; })) * 3.4 + 1.5;
      ensure(th + 3);
      ret.tiles.forEach(function (t, i) {
        var x = M + i * (tw + gap);
        doc.setFillColor('#fcfbff'); doc.setDrawColor(C.card); doc.setLineWidth(0.25); doc.roundedRect(x, y, tw, th, 1.6, 1.6, 'FD');
        var vs = fit(t.value, tw - 6, SERIF, 'bold', 12.5, 9);
        font(SERIF, 'bold', vs, C.brand); text(t.value, x + 3, y + 6.8);
        font(SANS, 'normal', 7.6, C.muted); tl[i].forEach(function (l, li) { doc.text(l, x + 3, y + 11.2 + li * 3.4); });
      });
      y += th + 4;

      // Chart, key and notes kept together
      font(SANS, 'normal', 7.6);
      var inputLines = doc.splitTextToSize(T(ret.inputs), W), noteLines = doc.splitTextToSize(T(ret.note), W);
      var chartH = 66, blockH = chartH + 7 + (inputLines.length + noteLines.length) * 3.5 + 3;
      ensure(blockH);
      mcChart(ret.chart, y, chartH);
      y += chartH + 3.5;
      doc.setFillColor('#5b3fa0'); doc.roundedRect(M, y - 2.2, 4.5, 2.6, 0.4, 0.4, 'F');
      font(SANS, 'normal', 7.8, C.muted); text('Typical result', M + 6.5, y);
      var kx = M + 6.5 + width('Typical result') + 7;
      doc.setFillColor('#e6dcf8'); doc.roundedRect(kx, y - 2.2, 4.5, 2.6, 0.4, 0.4, 'F');
      text('Range from poor to good returns (1 in 10 either side)', kx + 6.5, y);
      y += 4.8;
      font(SANS, 'normal', 7.6, C.muted);
      inputLines.concat(noteLines).forEach(function (l) { doc.text(l, M, y); y += 3.5; });
      y += 3;
    }

    /* ---------- Page 1 ---------- */
    header(true);
    var title = 'Your 360 Degree Personal Money Snapshot';
    var ts = fit(title, W, SERIF, 'bold', 21, 15);
    font(SERIF, 'bold', ts, C.heading); text(title, M, y + 11.5);
    font(SANS, 'normal', 9.5, C.muted);
    text('A summary of the answers you gave. It is a guide, not financial advice.', M, y + 18);
    y += 22;

    // Headline figures
    var gap = 3, cw = (W - gap * 3) / 4, ch = 19;
    report.stats.forEach(function (s, i) {
      var x = M + i * (cw + gap);
      doc.setDrawColor(C.card); doc.setLineWidth(0.25); doc.roundedRect(x, y, cw, ch, 1.8, 1.8, 'S');
      font(SANS, 'normal', 8, C.muted); text(s.label, x + 3.5, y + 6.2);
      var vs = fit(s.value, cw - 7, SERIF, 'bold', 14, 9);
      font(SERIF, 'bold', vs, C.brand); text(s.value, x + 3.5, y + 14.2);
    });
    y += ch + 4;

    // In plain English
    var pLines = layoutRich([{ t: report.plain }], W - 8, 9.5), plh = 5.1;
    var boxH = 11 + pLines.length * plh + 2;
    doc.setFillColor(C.tint); doc.roundedRect(M, y, W, boxH, 1.8, 1.8, 'F');
    font(SANS, 'bold', 9.5, C.heading); text('In plain English', M + 4, y + 6.5);
    drawRich(pLines, M + 4, y + 12, 9.5, plh, '#3d3657');
    y += boxH + 5;

    // Two tables side by side
    var colW = (W - 8) / 2, rowH = 6.6;
    function tableHeight(rows) { return 10 + rows.length * rowH; }
    function table(x, top, titleText, rows) {
      font(SERIF, 'bold', 12.5, C.heading); text(titleText, x, top + 6.5);
      var yy = top + 10;
      rows.forEach(function (r) {
        font(SANS, r.bold ? 'bold' : 'normal', 9, r.bold ? C.ink : '#2b2540');
        text(r.label, x, yy + 4.6);
        text(r.value, x + colW, yy + 4.6, { align: 'right' });
        yy += rowH;
        if (!r.last) hline(x, x + colW, yy - 0.3, r.rule ? C.strong : C.line, r.rule ? 0.35 : 0.2);
      });
      return yy;
    }
    var left = report.ownRows, right = report.monthRows;
    var th = Math.max(tableHeight(left), tableHeight(right));
    if (y + th > FOOT_TOP) {
      // Not enough room for both tables: put each on its own row
      ensure(tableHeight(left)); y = table(M, y, 'What you own and owe', left) + 4;
      ensure(tableHeight(right)); y = table(M, y, 'Each month', right) + 4;
    } else {
      table(M, y, 'What you own and owe', left);
      table(M + colW + 8, y, 'Each month', right);
      y += th + 4;
    }

    // Retirement (only when the visitor filled in their retirement plans)
    if (report.retirement) retirementSection(report.retirement);

    // Questions to discuss with an adviser (two columns)
    var qs = report.questions, half = Math.ceil(qs.length / 2), qColW = colW - 4, qlh = 4.9;
    function qLines(q) { font(SANS, 'normal', 9.5); return doc.splitTextToSize(T(q), qColW); }
    var colA = qs.slice(0, half).map(qLines), colB = qs.slice(half).map(qLines);
    function colHeight(col) { return col.reduce(function (h, l) { return h + l.length * qlh + 1.2; }, 0); }
    var qh = Math.max(colHeight(colA), colHeight(colB));
    heading('Questions to discuss with an adviser', qh + 2);
    [colA, colB].forEach(function (col, ci) {
      var x = M + ci * (colW + 8), yy = y + 3.6;
      col.forEach(function (lines) {
        doc.setFillColor(C.heading); doc.circle(x + 1.1, yy - 1.2, 0.6, 'F');
        font(SANS, 'normal', 9.5, '#2b2540');
        lines.forEach(function (l, li) { doc.text(l, x + 4, yy + li * qlh); });
        yy += lines.length * qlh + 1.2;
      });
    });
    y += qh + 4;

    // Call to action
    ensure(20);
    doc.setFillColor(C.brand); doc.roundedRect(M, y, W, 17, 1.8, 1.8, 'F');
    font(SANS, 'bold', 10.5, '#ffffff'); text('Book your free first conversation', M + 4, y + 7);
    font(SANS, 'normal', 9, C.onBrand); text('Call ' + report.phone + ' or visit our website. No obligation.', M + 4, y + 12.6);
    if (report.siteUrl) doc.link(M, y, W, 17, { url: report.siteUrl });
    y += 21;

    // Footer (disclaimers) on every page
    var total = doc.getNumberOfPages();
    for (var p = 1; p <= total; p++) {
      doc.setPage(p);
      hline(M, PW - M, FOOT_TOP + 2, C.line, 0.25);
      font(SANS, 'normal', 7.6, C.muted);
      var fy = FOOT_TOP + 6.5;
      report.disclaimers.forEach(function (d) {
        var lines = doc.splitTextToSize(T(d), W);
        lines.forEach(function (l) { doc.text(l, M, fy); fy += 3.6; });
        fy += 1.2;
      });
      if (total > 1) { font(SANS, 'normal', 7.6, C.muted); text('Page ' + p + ' of ' + total, PW - M, PH - 6, { align: 'right' }); }
    }
    doc.setProperties({ title: 'Your 360 Degree Personal Money Snapshot', author: 'Daya Investments', subject: 'Personal money snapshot', creator: 'Daya Investments website' });
    return doc;
  }

  root.DayaSnapshotPDF = { FILE_NAME: FILE_NAME, fileNameFor: fileNameFor, loadFonts: loadFonts, build: build };
})(typeof window !== 'undefined' ? window : this);
