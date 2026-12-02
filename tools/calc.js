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

  // תקרה אחת לכל הכלים: מעל עשרה מיליון = לא חוקי (NaN), וההודעה "מספר גדול מדי" (isBig)
  var MAX = 1e7, BIG = 'מספר גדול מדי.';
  // "1,000" = אלף (פסיק ואחריו בדיוק 3 ספרות, בלי נקודה, והספרה הראשונה 1-9). "0,500" = 0.5. "12,5" = 12.5. שלילי, לא חוקי או מעל התקרה = חסר (NaN)
  function parseNum(s) {
    var v = parseRaw(s);
    return v > MAX ? NaN : v;
  }
  // מספר תקין שעבר את התקרה: כדי להגיד "מספר גדול מדי" ולא "חסר"
  function isBig(s) { return parseRaw(s) > MAX; }
  function parseRaw(s) {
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

  // מרווח ביטחון (0 עד 100) ויעד (גדול מ-0 וקטן מ-100): הודעה לכל שדה לא חוקי. ריק = בלי הודעה
  function limits(mS, tS) {
    var out = { margin: '', target: '' }, m = String(mS == null ? '' : mS).trim(), t = String(tS == null ? '' : tS).trim();
    var mv = parseNum(m), tv = parseNum(t);
    if (m && !(mv >= 0 && mv <= 100)) out.margin = 'מרווח ביטחון: 0 עד 100.';
    if (t && !(tv > 0 && tv < 100)) out.target = 'יעד: מספר גדול מ-0 וקטן מ-100.';
    return out;
  }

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
    if (isFinite(margin) && (margin < 0 || margin > 100)) return { costs: costs, missing: missing, total: NaN, fc: NaN, net: NaN, floor: NaN };  // מרווח מחוץ ל-0 עד 100: אין תוצאה
    if (isFinite(margin)) total *= 1 + margin / 100;
    var net = price / (1 + VAT);
    var fc = net > 0 ? total / net * 100 : NaN;
    var floor = target > 0 && target < 100 ? total / (target / 100) * (1 + VAT) : NaN;
    if (missing > 0 || !isFinite(total)) return { costs: costs, missing: missing, total: total, fc: NaN, net: NaN, floor: NaN };
    return { costs: costs, missing: 0, total: total, fc: fc, net: net, floor: floor };
  }
  if (typeof module === 'object' && module.exports) module.exports = { parseNum: parseNum, isBig: isBig, BIG: BIG, MAX: MAX, compute: compute, limits: limits };
  // אותה פונקציה לכל הכלים (ציר מלח, הגדלת מתכון, המרות): נטענים אחרי calc.js
  // mzBigMsg: ההודעה של שדה, או "מספר גדול מדי" כשהערך בו עבר את התקרה
  if (typeof window === 'object' && window) {
    window.mzParseNum = parseNum; window.mzIsBig = isBig;
    window.mzBigMsg = function (id, msg) { var el = document.getElementById(id); return el && isBig(el.value) ? BIG : msg; };
  }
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
    var lim = limits($('margin').value, $('target').value);
    var res = compute(rows, lim.margin ? NaN : num($('margin')), num($('price')), num($('target')));
    if (lim.margin) res = { costs: res.costs, missing: res.missing, total: NaN, fc: NaN, net: NaN, floor: NaN };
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
    var big = [].some.call(form.querySelectorAll('input[inputmode=decimal]'), function (i) { return isBig(i.value); });
    var msg = [big ? BIG : res.missing ? 'חסרים נתונים ברכיב.' : '', lim.margin, lim.target].filter(Boolean);
    $('o-missing').hidden = !msg.length;
    $('o-missing').textContent = msg.join(' ');
  }

  var form = document.getElementById('calc');
  sample.forEach(addRow);
  $('add').addEventListener('click', function () {
    addRow().querySelector('input').focus();
    calc();
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('input', calc);
  calc();
})();
