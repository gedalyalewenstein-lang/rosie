// מחשבון ניצולת ופחת. רץ בדפדפן בלבד, לא שולח ולא שומר שום נתון. הפענוח מ-calc.js (mzParseNum)
(function () {
  'use strict';
  // קלט: מספר, null = שדה ריק, NaN = לא חוקי. err: הבעיה הראשונה ('' = הכול תקין)
  function yieldCalc(g, n, p, c) {
    var r = { y: NaN, w: NaN, netKg: NaN, cookKg: NaN, cy: NaN, err: '' };
    if (g === null || n === null) { r.err = 'empty'; return r; }
    if (!(g > 0) || !isFinite(g)) { r.err = 'gross'; return r; }
    if (!(n > 0) || !isFinite(n) || n > g) { r.err = 'net'; return r; }
    r.y = n / g * 100;
    r.w = 100 - r.y;
    var okP = p !== null && isFinite(p) && p >= 0;
    if (okP) r.netKg = g * p / n;
    else if (p !== null) r.err = 'price';
    if (c !== null) {
      if (!(c > 0) || !isFinite(c)) { r.err = r.err || 'cooked'; return r; }
      r.cy = c / g * 100;
      if (okP) r.cookKg = g * p / c;
    }
    return r;
  }
  // כמה לקנות ברוטו כדי לקבל need ק״ג נטו בניצולת y%
  function buyCalc(y, need) {
    if (y === null || need === null) return { gross: NaN, err: 'empty' };
    if (!(y > 0) || y > 100 || !isFinite(y)) return { gross: NaN, err: 'yield' };
    if (!(need > 0) || !isFinite(need)) return { gross: NaN, err: 'need' };
    return { gross: need / (y / 100), err: '' };
  }
  var MSG = {
    empty: 'מלאו משקל ברוטו ומשקל נטו.',
    gross: 'משקל ברוטו: מספר גדול מ-0, למשל 10.',
    net: 'משקל נטו: גדול מ-0 ולא יותר מהברוטו.',
    price: 'מחיר לק״ג: מספר בלבד, למשל 42.5.',
    cooked: 'משקל אחרי בישול: מספר גדול מ-0.',
    bempty: 'מלאו כמה צריך נטו ואת אחוז הניצולת.',
    yield: 'ניצולת: מספר גדול מ-0 ועד 100.',
    need: 'כמות נטו: מספר גדול מ-0.'
  };
  if (typeof module === 'object' && module.exports) module.exports = { yieldCalc: yieldCalc, buyCalc: buyCalc, MSG: MSG };
  if (typeof document === 'undefined') return;

  var P = window.mzParseNum;
  var $ = function (id) { return document.getElementById(id); };
  function val(id) { var s = $(id).value.trim(); return s ? P(s) : null; }
  function fmt(v, d) { return v.toLocaleString('he-IL', { maximumFractionDigits: d }); }
  function ils(v) { return isFinite(v) ? v.toLocaleString('he-IL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₪' : '-'; }
  function pct(v) { return isFinite(v) ? fmt(v, 1) + '%' : '-'; }
  function kg(v) { return isFinite(v) ? fmt(v, 2) + ' ק״ג' : '-'; }
  var FIELD = { gross: 'gross', net: 'net', price: 'price', cooked: 'cooked', yield: 'b-y', need: 'b-need' };
  function help(id, err, neutral) {
    $(id).textContent = err ? (FIELD[err] ? window.mzBigMsg(FIELD[err], MSG[err]) : MSG[err]) : '';
    $(id).classList.toggle('warn', !!err && !neutral);
  }

  function calcCost() {
    var c = val('cooked');
    var r = yieldCalc(val('gross'), val('net'), val('price'), c);
    $('o-net').textContent = ils(r.netKg);
    $('o-y').textContent = pct(r.y);
    $('o-w').textContent = pct(r.w);
    $('r-ck').hidden = $('r-cy').hidden = c === null;
    $('o-ck').textContent = ils(r.cookKg);
    $('o-cy').textContent = pct(r.cy);
    $('o-say').textContent = isFinite(r.y) ? 'מכל קילו שקניתם נשארים ' + fmt(r.y * 10, 0) + ' גרם לשימוש.' : '';
    help('h-cost', r.err, r.err === 'empty');
    return r;
  }
  function calcBuy() {
    var r = buyCalc(val('b-y'), val('b-need'));
    $('o-buy').textContent = kg(r.gross);
    $('b-say').textContent = isFinite(r.gross) ? 'מתוכם ' + kg(r.gross - val('b-need')) + ' ייצאו כפחת.' : '';
    help('h-buy', r.err === 'empty' ? 'bempty' : r.err, r.err === 'empty');
  }
  function mode() {
    var buy = document.querySelector('input[name=mode]:checked').value === 'buy';
    $('m-cost').hidden = buy;
    $('m-buy').hidden = !buy;
    if (buy && !$('b-y').value.trim()) {  // הניצולת שחושבה עוברת לחישוב הקנייה
      var r = calcCost();
      if (isFinite(r.y)) $('b-y').value = String(Math.round(r.y * 10) / 10);
    }
    calcBuy();
  }
  var form = $('calc');
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('input', function (e) {
    if (e.target.name === 'mode') return;
    calcCost(); calcBuy();
  });
  document.querySelectorAll('input[name=mode]').forEach(function (r) { r.addEventListener('change', mode); });
  calcCost(); mode();
})();
