/* 360 Degree Personal Money Snapshot
   Everything happens in this browser tab. Answers are held only in page memory: they are never
   sent anywhere, never written to cookies/localStorage/databases, and are wiped when the page is left. */
(function () {
  'use strict';
  var Model = window.DayaRetirement, PDF = window.DayaSnapshotPDF;
  var PHONE = '+44 783412345';

  /* ---------- Form definition ---------- */
  var SECTIONS = [
    { id: 'about', nav: 'About you', title: 'About you', blurb: 'A few details so your snapshot and retirement projection fit your stage of life.', fields: [
      { key: 'firstName', label: 'Your first name', type: 'text', hint: 'Optional. Used to personalise your report and its file name. Use letters only (A–Z) to have it in the file name.', placeholder: 'For example, Sam' },
      { key: 'age', label: 'Your age', type: 'int', unit: 'years', sim: true, min: 18, max: 85, placeholder: 'e.g. 45', hint: 'Between 18 and 85. Needed for the retirement projection.' },
      { key: 'retireAge', label: 'Age you would like to retire', type: 'int', unit: 'years', sim: true, min: 18, max: 90, placeholder: 'e.g. 67', hint: 'The same as or later than your age now. Needed for the retirement projection.' },
      { key: 'dependants', label: 'People who rely on your income', type: 'select', def: '0', hint: 'For example, children or a partner.',
        options: [['0', 'None'], ['1', '1 person'], ['2', '2 people'], ['3', '3 people'], ['4', '4 or more people']] },
      { key: 'housing', label: 'Your home', type: 'select', def: '', wide: true, hint: 'This helps us label your housing costs correctly.',
        options: [['', 'Please choose'], ['mortgage', 'I own it with a mortgage'], ['owned', 'I own it outright'], ['rent', 'I rent'], ['family', 'I live with family or friends'], ['other', 'Other']] }
    ] },
    { id: 'income', nav: 'Money coming in', title: 'Money coming in', blurb: 'Your income before and after tax. The yearly figure is used by the retirement simulator.', fields: [
      { key: 'income', label: 'Yearly income before tax', type: 'money', unit: 'a year', sim: true, max: 1e7, placeholder: 'e.g. 45,000', hint: 'Salary or self-employed profit, before tax and National Insurance. Used by the retirement simulator.' },
      { key: 'takeHome', label: 'Monthly take-home pay', type: 'money', unit: 'a month', required: true, max: 1e6, placeholder: 'e.g. 2,900', hint: 'What reaches your bank account each month, after tax and pension contributions.' },
      { key: 'otherIncome', label: 'Other monthly income, after tax', type: 'money', unit: 'a month', max: 1e6, placeholder: '0', hint: 'For example, rent from a property, benefits, or a partner\'s share of the bills.' },
      { key: 'incomeGrowth', label: 'Expected yearly pay rise', type: 'pct', unit: '% a year', sim: true, min: -10, max: 20, def: '3', hint: 'We\'ve suggested 3%. Change it if you expect something different.' }
    ], total: { label: 'Money in each month', get: function (c) { return c.moneyIn; } } },
    { id: 'spending', nav: 'Monthly spending', title: 'Monthly spending', blurb: 'Your usual monthly costs. Leave blank or enter 0 for anything that doesn\'t apply.', fields: [
      { key: 'housingCost', label: 'Mortgage or rent', type: 'money', unit: 'a month', max: 1e6, placeholder: '0' },
      { key: 'bills', label: 'Household bills', type: 'money', unit: 'a month', max: 1e6, placeholder: '0', hint: 'Energy, water, council tax, broadband and phone.' },
      { key: 'food', label: 'Food and groceries', type: 'money', unit: 'a month', max: 1e6, placeholder: '0' },
      { key: 'transport', label: 'Transport', type: 'money', unit: 'a month', max: 1e6, placeholder: '0', hint: 'Fuel, fares, parking and car running costs.' },
      { key: 'childcare', label: 'Childcare and school costs', type: 'money', unit: 'a month', max: 1e6, placeholder: '0' },
      { key: 'insurance', label: 'Insurance premiums', type: 'money', unit: 'a month', max: 1e6, placeholder: '0', hint: 'Life, health, home, car and pet cover.' },
      { key: 'debtRepay', label: 'Loan and credit card repayments', type: 'money', unit: 'a month', max: 1e6, placeholder: '0', hint: 'Not including your mortgage.' },
      { key: 'otherSpend', label: 'Everything else', type: 'money', unit: 'a month', max: 1e6, placeholder: '0', hint: 'Leisure, subscriptions, holidays, clothes and gifts.' }
    ], total: { label: 'Total spending each month', get: function (c) { return c.totalOut; } } },
    { id: 'own', nav: 'What you own', title: 'What you own', blurb: 'Roughly what each is worth today. Round numbers are fine.', fields: [
      { key: 'homeValue', label: 'Your home', type: 'money', max: 1e8, placeholder: '0', hint: 'What it would sell for today.' },
      { key: 'otherProperty', label: 'Other property', type: 'money', max: 1e8, placeholder: '0', hint: 'Buy-to-let, holiday home or land.' },
      { key: 'pensions', label: 'Pensions', type: 'money', max: 1e8, placeholder: '0', hint: 'Total value of workplace and personal pensions. Leave out the State Pension.' },
      { key: 'isas', label: 'ISAs', type: 'money', max: 1e8, placeholder: '0', hint: 'Cash, stocks and shares, and Lifetime ISAs.' },
      { key: 'investments', label: 'Other investments', type: 'money', max: 1e8, placeholder: '0', hint: 'Shares, funds or bonds held outside ISAs and pensions.' },
      { key: 'cash', label: 'Cash savings', type: 'money', max: 1e8, placeholder: '0', hint: 'Money in current and savings accounts you could get to quickly.' },
      { key: 'otherAssets', label: 'Other things of value', type: 'money', max: 1e8, placeholder: '0', wide: true, hint: 'For example, a car, or a share in a business.' }
    ], total: { label: 'Total you own', get: function (c) { return c.owned; } } },
    { id: 'owe', nav: 'What you owe', title: 'What you owe', blurb: 'How much is left to pay on each. Leave blank or enter 0 if you have none.', fields: [
      { key: 'mortgageBal', label: 'Mortgages', type: 'money', max: 1e8, placeholder: '0', hint: 'Still owed on your home and any other property.' },
      { key: 'carLoan', label: 'Car finance', type: 'money', max: 1e7, placeholder: '0' },
      { key: 'creditCards', label: 'Credit cards and overdrafts', type: 'money', max: 1e7, placeholder: '0' },
      { key: 'loans', label: 'Personal loans and other debts', type: 'money', max: 1e7, placeholder: '0' },
      { key: 'studentLoan', label: 'Student loan', type: 'money', max: 1e7, placeholder: '0', wide: true }
    ], total: { label: 'Total you owe', get: function (c) { return c.owed; } } },
    { id: 'retire', nav: 'Retirement plans', title: 'Retirement plans', blurb: 'Optional. Fill in your yearly saving and the retirement income you\'d like to add a retirement projection to your report, using the same simulator as our home page (5,000 simulations of possible investment returns). Leave both blank to skip it.', fields: [
      { key: 'balance', label: 'Savings you plan to use in retirement', type: 'money', sim: true, max: 1e8, placeholder: '0', wide: true, auto: true,
        hint: 'We fill this in from your pensions, ISAs and other investments. Change it if you plan to use something different.' },
      { key: 'saving', label: 'Yearly saving towards retirement', type: 'money', unit: 'a year', sim: true, max: 1e7, placeholder: 'e.g. 6,000', hint: 'Include your employer\'s pension contributions. Enter 0 if none.' },
      { key: 'spend', label: 'Yearly income you\'d like in retirement', type: 'money', unit: 'a year', sim: true, max: 1e7, placeholder: 'e.g. 30,000', hint: 'In today\'s money. We raise this with inflation each year.' },
      { heading: 'Assumptions', note: 'We\'ve suggested typical figures. Change them if you like.' },
      { key: 'savingGrowth', label: 'Yearly rise in your saving', type: 'pct', unit: '% a year', sim: true, min: -10, max: 20, def: '2', hint: 'How much your yearly saving goes up each year.' },
      { key: 'returnRate', label: 'Expected investment return', type: 'pct', unit: '% a year', sim: true, min: -10, max: 20, def: '5', hint: 'Before inflation. The simulator varies this by about 2 percentage points each year.' },
      { key: 'inflation', label: 'Inflation', type: 'pct', unit: '% a year', sim: true, min: 0, max: 20, def: '2.5', wide: true, hint: 'The Bank of England aims to keep inflation at 2%.' }
    ] },
    { id: 'safety', nav: 'Safety nets', title: 'Your safety nets', blurb: 'Three quick questions that help us suggest what to talk through with an adviser.', fields: [
      { key: 'lifeCover', label: 'Do you have life insurance?', type: 'choice', wide: true, options: ['Yes', 'No', 'Not sure'] },
      { key: 'incomeProtection', label: 'Do you have income protection or critical illness cover?', type: 'choice', wide: true, options: ['Yes', 'No', 'Not sure'] },
      { key: 'will', label: 'Do you have an up-to-date will?', type: 'choice', wide: true, options: ['Yes', 'No', 'Not sure'] }
    ] }
  ];

  var FIELDS = {};
  SECTIONS.forEach(function (s) { s.fields.forEach(function (f) { if (f.key) { f.section = s; FIELDS[f.key] = f; } }); });

  /* ---------- Helpers ---------- */
  var $ = function (id) { return document.getElementById(id); };
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function gbp(n) { var r = Math.round(n); return (r < 0 ? '−' : '') + '£' + Math.abs(r).toLocaleString('en-GB'); }
  function about(n) { var a = Math.abs(n), step = a >= 10000 ? 1000 : a >= 1000 ? 100 : a >= 100 ? 10 : 1; return '£' + (Math.round(a / step) * step).toLocaleString('en-GB'); }
  function groupDigits(n) { var p = String(n).split('.'); p[0] = Number(p[0]).toLocaleString('en-GB'); return p.join('.'); }

  function parseValue(f, raw, req) {
    if (req == null) req = !!f.required;
    var t = String(raw == null ? '' : raw).trim();
    if (f.type === 'text' || f.type === 'select' || f.type === 'choice') return { v: t };
    t = t.toLowerCase().replace(/[£,%\s]/g, '');
    if (t === '') return req ? { err: f.type === 'money' ? 'Please enter an amount. Enter 0 if none.' : 'Please enter a number.' } : { v: 0, blank: true };
    var mult = 1;
    if (f.type === 'money') { if (/k$/.test(t)) { mult = 1e3; t = t.slice(0, -1); } else if (/m$/.test(t)) { mult = 1e6; t = t.slice(0, -1); } }
    if (!/^-?\d*\.?\d+$/.test(t)) return { err: f.type === 'money' ? 'Please enter an amount in pounds, for example 25,000.' : f.type === 'pct' ? 'Please enter a percentage, for example 2.5.' : 'Please enter a whole number, for example 45.' };
    var v = parseFloat(t) * mult;
    if (f.type === 'int' && Math.round(v) !== v) return { err: 'Please enter a whole number of years.' };
    var min = f.min != null ? f.min : 0, max = f.max != null ? f.max : 1e9;
    if (v < min || v > max) return { err: f.type === 'money' ? 'Please enter an amount between £' + min.toLocaleString('en-GB') + ' and £' + max.toLocaleString('en-GB') + '.' : 'Please enter a number between ' + min + ' and ' + max + '.' };
    if (f.type === 'money') v = Math.round(v * 100) / 100;
    return { v: v };
  }

  /* ---------- Rendering the form ---------- */
  var touched = {}, autoBalance = true;
  var TICK = '<svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg>';

  function fieldHtml(f) {
    if (f.heading) return '<p class="assume">' + esc(f.heading) + '<small>' + esc(f.note) + '</small></p>';
    var id = 'f-' + f.key, hintId = id + '-hint', errId = id + '-err';
    var describ = (f.hint ? hintId + ' ' : '') + errId;
    var cls = 'field' + (f.wide ? ' wide' : '');
    var hint = f.hint ? '<p class="hint" id="' + hintId + '">' + esc(f.hint) + '</p>' : '';
    var err = '<p class="err" id="' + errId + '" hidden></p>';
    if (f.type === 'choice') {
      return '<fieldset class="' + cls + '" id="' + id + '" aria-describedby="' + describ + '"><legend>' + esc(f.label) + '</legend>' + hint +
        '<div class="pills">' + f.options.map(function (o) {
          return '<label><input type="radio" data-key="' + f.key + '" data-group="' + id + '" value="' + esc(o) + '"><span>' + esc(o) + '</span></label>';
        }).join('') + '</div>' + err + '</fieldset>';
    }
    var srUnit = f.type === 'money' ? (f.unit ? 'pounds ' + f.unit : 'pounds') : f.type === 'pct' ? 'percent a year' : f.type === 'int' ? 'years' : '';
    var label = '<label for="' + id + '">' + esc(f.label) + (srUnit ? '<span class="sr-only"> (' + srUnit + ')</span>' : '') + '</label>';
    var control;
    if (f.type === 'select') {
      control = '<div class="ctl"><select id="' + id + '" data-key="' + f.key + '" aria-describedby="' + describ + '">' +
        f.options.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === f.def ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>';
    } else {
      var mode = f.type === 'int' ? 'numeric' : f.type === 'text' ? 'text' : 'decimal';
      var extra = f.type === 'text' ? ' maxlength="40" autocapitalize="words" spellcheck="false"' : '';
      var pre = f.type === 'money' ? '<span class="pre" aria-hidden="true">£</span>' : '';
      var unitText = f.unit ? f.unit : '';
      var suf = unitText ? '<span class="suf" aria-hidden="true">' + esc(unitText) + '</span>' : '';
      var aria = '';
      control = '<div class="ctl">' + pre + '<input id="' + id + '" type="text" inputmode="' + mode + '" autocomplete="off"' + extra + aria +
        ' data-key="' + f.key + '" placeholder="' + esc(f.placeholder || '') + '" value="' + esc(f.def || '') + '" aria-describedby="' + describ + '"' + (f.required ? ' aria-required="true"' : '') + '>' + suf + '</div>';
    }
    var autoNote = f.auto ? '<p class="auto-note" id="autoNote" hidden>You changed this. <button type="button" class="linkish" id="autoReset">Use my pensions, ISAs and investments instead</button></p>' : '';
    return '<div class="' + cls + '" id="' + id + '-wrap">' + label + hint + control + autoNote + err + '</div>';
  }

  function renderForm() {
    $('sections').innerHTML = SECTIONS.map(function (s, i) {
      return '<section class="sec" id="sec-' + s.id + '" aria-labelledby="sec-' + s.id + '-h">' +
        '<div class="sec-head"><div class="sec-num" aria-hidden="true"><span>' + (i + 1) + '</span>' + TICK + '</div><div><h2 id="sec-' + s.id + '-h">' + esc(s.title) + '</h2><p>' + esc(s.blurb) + '</p></div></div>' +
        '<div class="grid">' + s.fields.map(fieldHtml).join('') + '</div>' +
        (s.total ? '<div class="subtotal" id="tot-' + s.id + '" aria-live="polite"><span>' + esc(s.total.label) + '</span><b>£0</b></div>' : '') +
        '</section>';
    }).join('');
    $('steps').innerHTML = SECTIONS.map(function (s) { return '<li><a href="#sec-' + s.id + '" id="step-' + s.id + '"><i aria-hidden="true"></i>' + esc(s.nav) + '</a></li>'; }).join('');
  }

  /* ---------- Reading values ---------- */
  function rawOf(key) {
    var f = FIELDS[key];
    if (f.type === 'choice') { var c = document.querySelector('input[data-key="' + key + '"]:checked'); return c ? c.value : ''; }
    return $('f-' + key).value;
  }
  /* The retirement projection is optional: it runs when the visitor enters a yearly saving or a retirement income. */
  function wantsRetirement() { return ['saving', 'spend'].some(function (k) { return String(rawOf(k)).trim() !== ''; }); }
  function isRequired(k, wants) { var f = FIELDS[k]; return !!f.required || (!!f.sim && wants); }
  function readAll() {
    var vals = {}, errs = {}, wants = wantsRetirement();
    Object.keys(FIELDS).forEach(function (k) { var r = parseValue(FIELDS[k], rawOf(k), isRequired(k, wants)); if (r.err) errs[k] = r.err; else vals[k] = r.v; });
    var ageGiven = String(rawOf('age')).trim() !== '' && String(rawOf('retireAge')).trim() !== '';
    if (ageGiven && !errs.age && !errs.retireAge && vals.retireAge < vals.age) errs.retireAge = 'Your retirement age needs to be the same as or later than your age now (' + vals.age + ').';
    return { vals: vals, errs: errs, wants: wants };
  }
  function n(v) { return typeof v === 'number' && isFinite(v) ? v : 0; }

  function compute(v) {
    var c = {};
    c.moneyIn = n(v.takeHome) + n(v.otherIncome);
    c.totalOut = ['housingCost', 'bills', 'food', 'transport', 'childcare', 'insurance', 'debtRepay', 'otherSpend'].reduce(function (s, k) { return s + n(v[k]); }, 0);
    c.left = c.moneyIn - c.totalOut;
    c.owned = ['homeValue', 'otherProperty', 'pensions', 'isas', 'investments', 'cash', 'otherAssets'].reduce(function (s, k) { return s + n(v[k]); }, 0);
    c.owed = ['mortgageBal', 'carLoan', 'creditCards', 'loans', 'studentLoan'].reduce(function (s, k) { return s + n(v[k]); }, 0);
    c.net = c.owned - c.owed;
    c.emMonths = c.totalOut > 0 ? n(v.cash) / c.totalOut : null;
    c.retireFromAssets = n(v.pensions) + n(v.isas) + n(v.investments);
    return c;
  }

  /* ---------- Wording ---------- */
  var WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  function halfRound(m) { return Math.round(m * 2) / 2; }
  function monthsShort(m) {
    if (m == null) return '–';
    var h = halfRound(m);
    if (h > 36) return 'Over 3 years';
    if (h === 0) return m > 0 ? 'Under 1 month' : 'None';
    var whole = Math.floor(h), half = h % 1 ? '½' : '';
    return (whole || '') + half + (h <= 1 ? ' month' : ' months');
  }
  function monthsWords(m) {
    var h = halfRound(m);
    if (h > 36) return 'more than three years';
    if (h === 0) return 'less than a month';
    var whole = Math.floor(h), half = h % 1 !== 0;
    if (whole === 0) return 'about half a month';
    var w = whole <= 12 ? WORDS[whole] : String(whole);
    return 'about ' + w + (half ? ' and a half' : '') + (whole === 1 && !half ? ' month' : ' months');
  }
  var ASSET_WORDS = { homeValue: 'your home', otherProperty: 'other property', pensions: 'your pensions', isas: 'your ISAs', investments: 'your other investments', cash: 'cash savings', otherAssets: 'other things of value' };

  function plainEnglish(v, c) {
    var s = [];
    if (c.owned === 0 && c.owed === 0) s.push('You haven\'t entered anything you own or owe.');
    else if (c.owed === 0) s.push('You own about ' + about(c.owned) + ' and have no debts, so your net worth is around ' + about(c.net) + '.');
    else if (c.net >= 0) s.push('You own about ' + about(c.owned) + ' and owe about ' + about(c.owed) + ', so your net worth is around ' + about(c.net) + '.');
    else s.push('You own about ' + about(c.owned) + ' and owe about ' + about(c.owed) + ', so at the moment you owe around ' + about(-c.net) + ' more than you own.');
    if (c.owned > 0) {
      var top = Object.keys(ASSET_WORDS).reduce(function (b, k) { return n(v[k]) > n(v[b]) ? k : b; }, 'homeValue');
      var share = n(v[top]) / c.owned;
      if (share > 0.5) s.push('Most of it is in ' + ASSET_WORDS[top] + '.');
      else s.push('The biggest part is ' + ASSET_WORDS[top] + '.');
    }
    var monthly = 'Each month about ' + about(c.moneyIn) + ' comes in and ' + about(c.totalOut) + ' goes out, ';
    if (Math.round(c.left) > 0) monthly += 'leaving roughly ' + about(c.left) + '.';
    else if (Math.round(c.left) === 0) monthly += 'which uses up everything that comes in.';
    else monthly += 'which is roughly ' + about(-c.left) + ' more than comes in.';
    s.push(monthly);
    if (c.emMonths == null) s.push('Add your monthly spending to see how long your cash savings would last.');
    else if (n(v.cash) === 0) s.push('You don\'t have any cash savings to fall back on at the moment.');
    else s.push('Your cash savings would cover ' + monthsWords(c.emMonths) + ' of spending.');
    return s.join(' ');
  }

  function lastsText(years, r, ra) {
    if (years >= r.H) return 'the full ' + r.H + ' years we simulated, to age ' + (ra + r.H) + ' or beyond';
    var y = Math.floor(years);
    if (y < 1) return 'less than a year, to age ' + ra;
    return 'about ' + y + (y === 1 ? ' year' : ' years') + ', to age ' + Math.floor(ra + years);
  }
  function ageOut(years, r, ra) { return years >= r.H ? (ra + r.H) + '+' : String(Math.floor(ra + years)); }

  function adviserQuestions(v, c, r) {
    var q = [], dep = Number(v.dependants) || 0;
    if (c.left < 0) q.push('How can I bring my monthly spending back in line with my income?');
    if (c.emMonths == null || c.emMonths < 6) q.push('Is my emergency fund the right size for me?');
    if (!r || r.full < 0.8 || r.p50 < r.H) q.push('Am I on track for the retirement I want?');
    else q.push('How can I make the most of my retirement savings?');
    if (n(v.creditCards) + n(v.loans) > 0) q.push('Should I pay off my debts before saving more?');
    if (c.owned > 325000) q.push('Could inheritance tax affect my family?');
    if (v.lifeCover !== 'Yes' || v.incomeProtection !== 'Yes') q.push(dep > 0 || n(v.mortgageBal) > 0 ? 'Would my family be protected if I couldn\'t work?' : 'Would I be protected if I couldn\'t work?');
    if (v.will !== 'Yes') q.push('Do I need a will, or does mine need updating?');
    if (n(v.mortgageBal) > 0) q.push('Is my mortgage still the right deal for me?');
    if (q.length < 4) q.push('Am I making the most of my ISA and pension allowances?');
    return q.slice(0, 6);
  }

  /* ---------- Report (shared by the screen and the PDF) ---------- */
  function buildReport(v, c, r) {
    var ra = v.retireAge;
    var housingLabel = v.housing === 'rent' ? 'Rent' : v.housing === 'mortgage' ? 'Mortgage' : 'Mortgage or rent';
    var ownRows = [];
    [['homeValue', 'Home'], ['otherProperty', 'Other property'], ['pensions', 'Pensions'], ['isas', 'ISAs'], ['investments', 'Other investments'], ['cash', 'Cash savings'], ['otherAssets', 'Other things of value']]
      .forEach(function (p) { if (n(v[p[0]]) > 0) ownRows.push({ label: p[1], value: gbp(v[p[0]]) }); });
    ownRows.push({ label: 'Total owned', value: gbp(c.owned), bold: true, rule: true });
    [['mortgageBal', 'Mortgage'], ['carLoan', 'Car loan'], ['creditCards', 'Credit cards and overdrafts'], ['loans', 'Personal loans and other debts'], ['studentLoan', 'Student loan']]
      .forEach(function (p) { if (n(v[p[0]]) > 0) ownRows.push({ label: p[1], value: gbp(-v[p[0]]) }); });
    ownRows.push({ label: 'Net worth', value: gbp(c.net), bold: true, last: true });

    var monthRows = [];
    if (n(v.otherIncome) > 0) { monthRows.push({ label: 'Take-home pay', value: gbp(v.takeHome) }); monthRows.push({ label: 'Other income', value: gbp(v.otherIncome) }); }
    monthRows.push({ label: 'Money in (after tax)', value: gbp(c.moneyIn), bold: true, rule: true });
    [['housingCost', housingLabel], ['bills', 'Household bills'], ['food', 'Food'], ['transport', 'Transport'], ['childcare', 'Childcare and school'], ['insurance', 'Insurance'], ['debtRepay', 'Loan and card repayments'], ['otherSpend', 'Other spending']]
      .filter(function (p) { return n(v[p[0]]) > 0; })
      .sort(function (a, b) { return n(v[b[0]]) - n(v[a[0]]); })
      .forEach(function (p) { monthRows.push({ label: p[1], value: gbp(v[p[0]]) }); });
    monthRows.push({ label: 'Total out', value: gbp(c.totalOut) });
    monthRows.push({ label: c.left < 0 ? 'Shortfall' : 'Left over', value: gbp(c.left), bold: true, last: true });

    var retirement = r ? retirementReport(v, r) : null;
    var name = String(v.firstName || '').trim();
    return {
      dateText: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
      preparedFor: name ? 'For ' + name : 'Based on your answers',
      fileName: PDF.fileNameFor(name),
      stats: [
        { label: 'Net worth', value: gbp(c.net), neg: c.net < 0 },
        { label: 'Left each month', value: gbp(c.left), neg: c.left < 0 },
        { label: 'Emergency savings', value: monthsShort(c.emMonths) },
        r ? { label: 'Savings last to', value: 'Age ' + ageOut(r.p50, r, ra) } : { label: 'Total you owe', value: gbp(c.owed) }
      ],
      plain: plainEnglish(v, c),
      ownRows: ownRows, monthRows: monthRows,
      retirement: retirement,
      questions: adviserQuestions(v, c, r),
      phone: PHONE,
      siteUrl: location.protocol.indexOf('http') === 0 ? location.origin + '/#contact' : '',
      disclaimers: [
        'This summary is a guide based only on the information you provided. It is not financial advice and does not take account of your full circumstances. Projections are not guaranteed; the value of investments can go down as well as up. Figures exclude the State Pension, tax and charges.',
        'Daya Investments Limited is authorised and regulated by the Financial Conduct Authority (FRN 12345). Registered in England and Wales, company number 78396. Registered office: 30 Battalion Drive, Northampton, NN4 8RB.'
      ]
    };
  }

  /* Retirement outputs, shared by the screen and the PDF. */
  function retirementReport(v, r) {
    var ra = v.retireAge;
    var pctTxt = function (x) { return (Math.round(x * 10) / 10).toLocaleString('en-GB') + '%'; };
    var share = r.incomeAtRet > 0 ? ' That\'s about ' + Math.round(v.spend / r.incomeAtRet * 100) + '% of your projected income just before retirement.' : '';
    var segs = [
      { t: 'You plan to retire at ' + ra + ' and spend ' + gbp(v.spend) + ' a year in today\'s money, with typical savings at retirement of about ' },
      { t: about(r.pot50), b: true },
      { t: ' (today\'s money).' + share + ' Typical result: savings last ' },
      { t: lastsText(r.p50, r, ra), b: true },
      { t: '. With poor returns (1 in 10 simulations): ' },
      { t: lastsText(r.p10, r, ra), b: true },
      { t: '. Chance your savings last all ' + r.H + ' years: ' },
      { t: Math.round(r.full * 100) + '%', b: true },
      { t: '.' }
    ];
    return {
      segs: segs,
      inputs: 'Based on: age ' + v.age + ', retiring at ' + ra + '; income ' + gbp(v.income) + ' a year, rising ' + pctTxt(v.incomeGrowth) +
        ' a year; retirement savings today ' + gbp(v.balance) + '; saving ' + gbp(v.saving) + ' a year, rising ' + pctTxt(v.savingGrowth) +
        ' a year; expected return ' + pctTxt(v.returnRate) + ' a year (varied by about 2 percentage points); inflation ' + pctTxt(v.inflation) + ' a year.',
      tiles: [
        { value: about(r.pot50), label: 'Typical savings when you retire, in today\'s money' },
        { value: 'Age ' + ageOut(r.p50, r, ra), label: 'Typical result: how long your money lasts' },
        { value: 'Age ' + ageOut(r.p10, r, ra), label: 'Poor returns (1 in 10 simulations)' },
        { value: Math.round(r.full * 100) + '%', label: 'Chance your money lasts all ' + r.H + ' years' }
      ],
      chart: { bands: r.bands, N: r.N, H: r.H, startAge: v.age, retireAge: ra, runs: Model.RUNS },
      note: 'Figures are in today\'s money. The chart summarises ' + Model.RUNS.toLocaleString('en-GB') + ' simulated paths: the line is the typical (middle) result and the shaded area is the range between poor and good returns (1 in 10 either side). Excludes the State Pension, tax and charges. Results change slightly each time the simulator runs.'
    };
  }

  /* ---------- Retirement chart (same style as the home page simulator) ---------- */
  function chart(a, r) {
    var W = 640, Hh = 260, L = 64, R = 14, Tp = 14, B = 36, nB = r.bands.length - 1;
    var max = 0; r.bands.forEach(function (b) { if (b[2] > max) max = b[2]; }); if (max <= 0) max = 1;
    var step10 = Math.pow(10, Math.floor(Math.log10(max))); var nice = Math.ceil(max / step10) * step10;
    var x = function (i) { return L + (W - L - R) * (nB ? i / nB : 0); };
    var y = function (val) { return Tp + (Hh - Tp - B) * (1 - val / nice); };
    var line = function (idx) { return r.bands.map(function (b, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(b[idx]).toFixed(1); }).join(' '); };
    var band = r.bands.map(function (b, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(b[2]).toFixed(1); }).join(' ') + ' ' +
      r.bands.slice().reverse().map(function (b, i) { return 'L' + x(nB - i).toFixed(1) + ' ' + y(b[0]).toFixed(1); }).join(' ') + 'Z';
    var grid = '';
    for (var g = 0; g <= 4; g++) {
      var val = nice * g / 4, yy = y(val);
      grid += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yy + '" y2="' + yy + '" stroke="#ece5f9"/>' +
        '<text x="' + (L - 8) + '" y="' + (yy + 4) + '" text-anchor="end" font-size="11" fill="#565070">' + (val >= 1e6 ? '£' + (val / 1e6).toLocaleString('en-GB') + 'm' : '£' + Math.round(val / 1e3).toLocaleString('en-GB') + 'k') + '</text>';
    }
    var ages = '', every = nB > 40 ? 10 : 5;
    for (var i = 0; i <= nB; i++) { var ag = a.age + i; if (ag % every === 0 || i === 0) ages += '<text x="' + x(i) + '" y="' + (Hh - 14) + '" text-anchor="middle" font-size="11" fill="#565070">' + ag + '</text>'; }
    var rx = x(r.N);
    return '<svg class="sim-chart" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Chart of projected savings by age, in today\'s money, showing the typical result and the range between poor and good returns">' +
      grid + '<path d="' + band + '" fill="#cbb8f2" opacity=".45"/>' +
      '<path d="' + line(1) + '" fill="none" stroke="#5b3fa0" stroke-width="2.5"/>' +
      '<line x1="' + rx + '" x2="' + rx + '" y1="' + Tp + '" y2="' + (Hh - B) + '" stroke="#3b2a66" stroke-dasharray="4 4"/>' +
      '<text x="' + (rx + 6) + '" y="' + (Tp + 12) + '" font-size="11" fill="#3b2a66">Retire at ' + a.retireAge + '</text>' +
      ages + '<text x="' + ((L + W - R) / 2) + '" y="' + (Hh - 2) + '" text-anchor="middle" font-size="11" fill="#565070">Age</text></svg>';
  }

  function tableHtml(rows) {
    return '<table class="sh-table"><tbody>' + rows.map(function (r) {
      return '<tr class="' + (r.bold ? 'b ' : '') + (r.rule ? 'rule' : '') + '"><td>' + esc(r.label) + '</td><td>' + esc(r.value) + '</td></tr>';
    }).join('') + '</tbody></table>';
  }

  function renderSheet(rep, v, r) {
    $('sheet').innerHTML =
      '<div class="sh-head"><div class="sh-brand">Daya Investments</div><div class="sh-meta">Prepared ' + esc(rep.dateText) + '<br>' + esc(rep.preparedFor) + '</div></div>' +
      '<h2 class="sh-title">Your 360 Degree Personal Money Snapshot</h2>' +
      '<p class="sh-lede">A summary of the answers you gave. It is a guide, not financial advice.</p>' +
      '<div class="sh-stats">' + rep.stats.map(function (s) { return '<div class="sh-stat"><span>' + esc(s.label) + '</span><b' + (s.neg ? ' class="neg"' : '') + '>' + esc(s.value) + '</b></div>'; }).join('') + '</div>' +
      '<div class="sh-plain"><h3>In plain English</h3><p>' + esc(rep.plain) + '</p></div>' +
      '<div class="sh-cols"><div><h3 class="sh-h">What you own and owe</h3>' + tableHtml(rep.ownRows) + '</div>' +
      '<div><h3 class="sh-h">Each month</h3>' + tableHtml(rep.monthRows) + '</div></div>' +
      (rep.retirement ?
        '<div class="sh-retire"><h3 class="sh-h">Retirement (from the simulator)</h3>' +
        '<p>' + rep.retirement.segs.map(function (s) { return s.b ? '<strong>' + esc(s.t) + '</strong>' : esc(s.t); }).join('') + '</p>' +
        '<div class="sim-stats">' + rep.retirement.tiles.map(function (t) { return '<div class="sim-stat"><b>' + esc(t.value) + '</b><span>' + esc(t.label) + '</span></div>'; }).join('') + '</div>' +
        chart(v, r) +
        '<div class="sim-key"><span><i style="background:#5b3fa0"></i>Typical result</span><span><i style="background:#cbb8f2"></i>Range from poor to good returns (1 in 10 either side)</span></div>' +
        '<p class="sh-inputs">' + esc(rep.retirement.inputs) + '</p></div>'
      : '<div class="sh-retire sh-skip"><h3 class="sh-h">Retirement</h3><p>You didn\'t add any retirement plans, so this snapshot has no retirement projection. <button type="button" class="linkish" data-action="add-retirement">Add your retirement plans</button> to include one, with the simulator chart, in your report.</p></div>') +
      '<div class="sh-q"><h3 class="sh-h">Questions to discuss with an adviser</h3><ul>' + rep.questions.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="sh-cta"><div><strong>Book your free first conversation</strong><span>Call ' + esc(PHONE) + ' or book online. No obligation.</span></div><a class="btn" href="/#contact">Book a free conversation</a></div>' +
      '<div class="sh-foot">' + rep.disclaimers.map(function (d) { return '<p>' + esc(d) + '</p>'; }).join('') + '</div>';
  }

  /* ---------- Live updates ---------- */
  var RING_COLORS = { empty: '#ece5f9', partial: '#cbb8f2', done: '#5b3fa0' };
  function arcPath(cx, cy, rr, a0, a1) {
    var p = function (a) { var t = (a - 90) * Math.PI / 180; return (cx + rr * Math.cos(t)).toFixed(2) + ' ' + (cy + rr * Math.sin(t)).toFixed(2); };
    return 'M' + p(a0) + ' A' + rr + ' ' + rr + ' 0 ' + (a1 - a0 > 180 ? 1 : 0) + ' 1 ' + p(a1);
  }
  function drawRing(svg, states, width) {
    var seg = 360 / states.length;
    svg.innerHTML = states.map(function (s, i) {
      return '<path d="' + arcPath(60, 60, 50, i * seg + 3, (i + 1) * seg - 3) + '" fill="none" stroke="' + RING_COLORS[s] + '" stroke-width="' + width + '"/>';
    }).join('');
  }
  function sectionState(s, vals, errs) {
    var keys = s.fields.filter(function (f) { return f.key; }).map(function (f) { return f.key; });
    var wants = wantsRetirement();
    var req = keys.filter(function (k) { return isRequired(k, wants); });
    var entered = keys.some(function (k) { return touched[k] && String(rawOf(k)).trim() !== ''; });
    var reqOk = req.every(function (k) { return !errs[k]; });
    if (req.length ? reqOk : entered) return 'done';
    return entered ? 'partial' : 'empty';
  }
  function setFig(el, text, neg) { el.textContent = text; el.classList.toggle('neg', !!neg); }

  function update() {
    var all = readAll(), v = all.vals, c = compute(v);
    if (autoBalance) {
      var any = ['pensions', 'isas', 'investments'].some(function (k) { return String(rawOf(k)).trim() !== ''; });
      $('f-balance').value = any ? groupDigits(Math.round(c.retireFromAssets)) : '';
      all = readAll(); v = all.vals;
    }
    SECTIONS.forEach(function (s) {
      if (s.total) { var el = $('tot-' + s.id); var val = s.total.get(c); el.querySelector('b').textContent = gbp(val); }
    });
    var states = SECTIONS.map(function (s) {
      var st = sectionState(s, v, all.errs);
      $('sec-' + s.id).classList.toggle('is-done', st === 'done');
      var step = $('step-' + s.id); step.parentNode.className = st;
      return st;
    });
    drawRing($('ring'), states, 12); drawRing($('miniRing'), states, 16);
    $('ringCount').textContent = states.filter(function (s) { return s === 'done'; }).length;
    var hasMoney = c.moneyIn > 0 || c.totalOut > 0;
    setFig($('liveNet'), c.owned || c.owed ? gbp(c.net) : '–', c.net < 0);
    setFig($('liveLeft'), hasMoney ? gbp(c.left) : '–', c.left < 0);
    setFig($('mLeft'), hasMoney ? gbp(c.left) : '–', c.left < 0);
    setFig($('liveEm'), c.emMonths == null ? '–' : monthsShort(c.emMonths));
    return all;
  }

  function showError(key, msg) {
    var f = FIELDS[key], wrap = f.type === 'choice' ? $('f-' + key) : $('f-' + key + '-wrap'), err = $('f-' + key + '-err');
    if (!wrap) return;
    wrap.classList.toggle('invalid', !!msg);
    err.textContent = msg || ''; err.hidden = !msg;
    var input = f.type === 'choice' ? null : $('f-' + key);
    if (input) { if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
  }

  /* ---------- Submit, results, download ---------- */
  var current = null;

  function onSubmit(e) {
    if (e) e.preventDefault();
    Object.keys(FIELDS).forEach(function (k) { touched[k] = true; });
    var all = update(), keys = Object.keys(FIELDS).filter(function (k) { return all.errs[k]; });
    Object.keys(FIELDS).forEach(function (k) { showError(k, all.errs[k]); });
    var box = $('formErrors');
    if (keys.length) {
      box.innerHTML = '<strong>Please check ' + (keys.length === 1 ? 'one answer' : keys.length + ' answers') + ':</strong><ul>' +
        keys.map(function (k) { return '<li><a href="#f-' + k + '">' + esc(FIELDS[k].label) + '</a>: ' + esc(all.errs[k]) + '</li>'; }).join('') + '</ul>';
      box.hidden = false;
      var first = $('f-' + keys[0]);
      if (first) { first.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(function () { var t = first.tagName === 'FIELDSET' ? first.querySelector('input') : first; if (t) t.focus({ preventScroll: true }); }, 350); }
      return;
    }
    box.hidden = true;
    var v = all.vals, c = compute(v);
    var btns = document.querySelectorAll('button[type=submit]');
    btns.forEach(function (b) { b.disabled = true; b.dataset.label = b.textContent; b.textContent = all.wants ? 'Running 5,000 simulations…' : 'Creating your snapshot…'; });
    setTimeout(function () {
      var r = all.wants ? Model.simulate({ age: v.age, retireAge: v.retireAge, income: v.income, incomeGrowth: v.incomeGrowth, inflation: v.inflation,
        balance: v.balance, saving: v.saving, savingGrowth: v.savingGrowth, returnRate: v.returnRate, spend: v.spend }) : null;
      if (r && r.H <= 0) r = null;
      var rep = buildReport(v, c, r);
      current = rep;
      renderSheet(rep, v, r);
      btns.forEach(function (b) { b.disabled = false; b.textContent = b.dataset.label; });
      $('formView').hidden = true; document.querySelector('.intro').hidden = true;
      $('resultView').hidden = false; $('dlStatus').textContent = ''; $('dlStatus').className = 'dl-status';
      $('mSubmit').hidden = true; $('mDownload').hidden = false; $('miniRing').style.display = 'none';
      document.querySelector('.mbar-fig span').textContent = 'Your snapshot is ready'; $('mLeft').hidden = true;
      window.scrollTo(0, 0); $('resultView').focus({ preventScroll: true });
    }, 40);
  }

  function backToForm() {
    $('resultView').hidden = true; $('formView').hidden = false; document.querySelector('.intro').hidden = false;
    $('mSubmit').hidden = false; $('mDownload').hidden = true; $('miniRing').style.display = '';
    document.querySelector('.mbar-fig span').textContent = 'Left each month'; $('mLeft').hidden = false;
    update();
    $('sec-about').scrollIntoView({ block: 'start' });
  }

  function clearAll() {
    current = null; touched = {}; autoBalance = true;
    $('sheet').innerHTML = '';
    Object.keys(FIELDS).forEach(function (k) {
      var f = FIELDS[k];
      if (f.type === 'choice') document.querySelectorAll('input[data-key="' + k + '"]').forEach(function (i) { i.checked = false; });
      else $('f-' + k).value = f.def || '';
      showError(k, '');
    });
    $('autoNote').hidden = true; $('formErrors').hidden = true;
  }

  function download() {
    if (!current) return;
    var status = $('dlStatus'), btns = [$('dlBtn'), $('mDownload')];
    if (!window.jspdf || !window.jspdf.jsPDF) { status.className = 'dl-status bad'; status.textContent = 'Sorry, the PDF tool has not loaded yet. Please wait a moment and try again.'; return; }
    btns.forEach(function (b) { b.disabled = true; });
    status.className = 'dl-status'; status.textContent = 'Preparing your PDF…';
    PDF.loadFonts('/assets/fonts/').catch(function () { return null; }).then(function (fonts) {
      var doc = PDF.build(window.jspdf.jsPDF, current, fonts);
      doc.save(current.fileName);
      status.textContent = 'Your PDF has been saved to your device as ' + current.fileName + '.';
    }).catch(function () {
      status.className = 'dl-status bad'; status.textContent = 'Sorry, the PDF could not be created. Please try again, or use your browser\'s print option to save this page.';
    }).then(function () { btns.forEach(function (b) { b.disabled = false; }); });
  }

  /* ---------- Wire up ---------- */
  function init() {
    if (!Model || !PDF) return;
    renderForm();
    var form = $('snapForm');
    form.addEventListener('input', function (e) {
      var k = e.target.dataset && e.target.dataset.key; if (!k) return;
      touched[k] = true;
      if (k === 'balance') { autoBalance = false; $('autoNote').hidden = false; }
      if (k === 'retireAge' || k === 'age') { showError('retireAge', ''); }
      showError(k, '');
      update();
    });
    form.addEventListener('change', function (e) {
      var k = e.target.dataset && e.target.dataset.key; if (!k) return;
      touched[k] = true; update();
    });
    form.addEventListener('focusout', function (e) {
      var k = e.target.dataset && e.target.dataset.key; if (!k || !touched[k]) return;
      var f = FIELDS[k], el = e.target;
      if (f.type === 'money') { var r = parseValue(f, el.value); if (!r.err && !r.blank) el.value = groupDigits(r.v); }
      var all = update();
      if (String(el.value).trim() !== '' || f.required) showError(k, all.errs[k]);
      if (k === 'age' && touched.retireAge) showError('retireAge', all.errs.retireAge);
    });
    form.addEventListener('submit', onSubmit);
    $('autoReset').addEventListener('click', function () { autoBalance = true; $('autoNote').hidden = true; showError('balance', ''); update(); });
    $('dlBtn').addEventListener('click', download);
    $('mDownload').addEventListener('click', download);
    $('editBtn').addEventListener('click', backToForm);
    $('sheet').addEventListener('click', function (e) {
      if (e.target.dataset && e.target.dataset.action === 'add-retirement') { backToForm(); $('sec-retire').scrollIntoView({ block: 'start' }); setTimeout(function () { $('f-saving').focus({ preventScroll: true }); }, 50); }
    });
    $('resetBtn').addEventListener('click', function () { clearAll(); backToForm(); window.scrollTo(0, 0); });
    // Privacy: wipe everything from the page when the visitor leaves (including back/forward cache).
    window.addEventListener('pagehide', clearAll);
    window.addEventListener('pageshow', function (e) { if (e.persisted) { clearAll(); backToForm(); window.scrollTo(0, 0); } });
    update();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
