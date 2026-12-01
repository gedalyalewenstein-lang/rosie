// מחשבון עלות מנה ופוד קוסט. רץ בדפדפן בלבד, לא שולח שום נתון.
(function () {
  'use strict';
  var VAT = 0.18;

  // דוגמה מהמדריך: חזה עוף, תפוחי אדמה, שמן, תבלינים, רוטב, קישוט
  var sample = [
    ['חזה עוף', 180, 38, 90],
    ['תפוחי אדמה', 150, 5, 80],
    ['שמן', 30, 12, 100],
    ['מלח ותבלינים', 10, 20, 100],
    ['רוטב מבאץ\'', 60, 12, 100],
    ['ירק לקישוט', 20, 20, 100]
  ];

  // "1,000" = אלף (פסיק ואחריו בדיוק 3 ספרות, בלי נקודה, והספרה הראשונה 1-9). "0,500" = 0.5. "12,5" = 12.5. שלילי או לא חוקי = חסר (NaN)
  function parseNum(s) {
    s = String(s == null ? '' : s).trim();
    if (s.indexOf(',') >= 0) {
      if (s.indexOf('.') < 0 && /^[1-9]\d{0,2}(,\d{3})+$/.test(s)) s = s.replace(/,/g, '');
      else if ((s.match(/,/g) || []).length === 1) s = s.replace(',', '.');
      else return NaN;
    }
    if (!/^\d*\.?\d+$|^\d+\.$/.test(s)) return NaN;
    var v = parseFloat(s);
    return isFinite(v) && v >= 0 ? v : NaN;
  }
  function num(el) { return parseNum(el.value); }

  // rows: [[גרם, ₪ לק״ג, ניצולת %], ...]. שורה ריקה לגמרי לא נספרת. כשחסר נתון: fc, net ו-floor הם NaN
  function compute(rows, margin, price, target) {
    var total = 0, missing = 0, costs = [];
    rows.forEach(function (r) {
      var g = r[0], p = r[1], y = r[2];
      if (!isFinite(g) || !isFinite(p) || !isFinite(y) || y <= 0 || y > 100) { costs.push(NaN); missing++; return; }
      var c = (g / 1000) / (y / 100) * p;
      if (!isFinite(c)) { costs.push(NaN); missing++; return; }
      costs.push(c);
      total += c;
    });
    if (isFinite(margin)) total *= 1 + margin / 100;
    var net = price / (1 + VAT);
    var fc = net > 0 ? total / net * 100 : NaN;
    var floor = target > 0 ? total / (target / 100) * (1 + VAT) : NaN;
    if (missing > 0 || !isFinite(total)) return { costs: costs, missing: missing, total: total, fc: NaN, net: NaN, floor: NaN };
    return { costs: costs, missing: 0, total: total, fc: fc, net: net, floor: floor };
  }
  if (typeof module === 'object' && module.exports) module.exports = { parseNum: parseNum, compute: compute };
  // אותה פונקציה לכל הכלים (ציר מלח, הגדלת מתכון, המרות): נטענים אחרי calc.js
  if (typeof window === 'object' && window) window.mzParseNum = parseNum;
  if (typeof document === 'undefined') return;
  var list = document.getElementById('rows');
  var tpl = document.getElementById('row-tpl');
  if (!list || !tpl) return;  // דף של כלי אחר
  var $ = function (id) { return document.getElementById(id); };
  function ils(v) {
    return isFinite(v) ? v.toLocaleString('he-IL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₪' : '-';
  }
  function pct(v) {
    return isFinite(v) ? v.toLocaleString('he-IL', { maximumFractionDigits: 1 }) + '%' : '-';
  }

  function addRow(d) {
    var node = tpl.content.firstElementChild.cloneNode(true);
    var n = list.children.length + 1;
    node.querySelectorAll('[data-f]').forEach(function (inp, i) {
      var id = 'r' + n + '-' + inp.dataset.f + '-' + Date.now();
      inp.id = id;
      inp.previousElementSibling.htmlFor = id;
      if (d) inp.value = d[i];
    });
    node.querySelector('.del').addEventListener('click', function () {
      node.remove();
      $('add').focus();
      calc();
    });
    list.appendChild(node);
    return node;
  }

  function calc() {
    var rows = [], outs = [];
    list.querySelectorAll('.row').forEach(function (r) {
      var f = function (k) { return r.querySelector('[data-f=' + k + ']'); };
      if (!f('g').value.trim() && !f('p').value.trim() && !f('y').value.trim()) { r.querySelector('.out b').textContent = '-'; r.querySelector('.out b').classList.remove('warn'); return; }
      rows.push([num(f('g')), num(f('p')), num(f('y'))]);
      outs.push(r.querySelector('.out b'));
    });
    var res = compute(rows, num($('margin')), num($('price')), num($('target')));
    res.costs.forEach(function (c, i) {
      outs[i].textContent = isFinite(c) ? ils(c) : 'חסר נתון';
      outs[i].classList.toggle('warn', !isFinite(c));
    });
    $('o-cost').textContent = ils(res.total);
    $('o-fc').textContent = pct(res.fc);
    $('o-net').textContent = ils(res.net);
    $('b-cost').textContent = ils(res.total);
    $('b-fc').textContent = pct(res.fc);
    $('o-floor').textContent = ils(res.floor);
    $('o-missing').hidden = res.missing === 0;
    $('o-missing').textContent = 'חסרים נתונים ברכיב.';
  }

  sample.forEach(addRow);
  $('add').addEventListener('click', function () {
    addRow().querySelector('input').focus();
    calc();
  });
  var form = document.getElementById('calc');
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('input', calc);
  calc();
})();
