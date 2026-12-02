// מחשבון מחיר תפריט לפי יעד Food cost. רץ בדפדפן בלבד, לא שולח ולא שומר שום נתון. הפענוח מ-calc.js (mzParseNum)
(function () {
  'use strict';
  // עיגול תמיד כלפי מעלה, כדי שה-Food cost לא יעבור את היעד. 1e-7: שגיאת נקודה צפה לא מקפיצה שקל
  function roundUp(v, mode) {
    if (mode === 'one') return Math.ceil(v - 1e-7);
    if (mode === 'five') return Math.ceil(v / 5 - 1e-7) * 5;
    if (mode === 'nine') return Math.ceil((Math.ceil(v - 1e-7) - 9) / 10) * 10 + 9;
    return Math.round(v * 100) / 100;  // 'none': לאגורה הקרובה, כמו המחיר המדויק שמוצג
  }
  // קלט: מספר, null = ריק, NaN = לא חוקי. target ו-vat באחוזים
  function priceCalc(cost, target, vat, mode) {
    var r = { exact: NaN, menu: NaN, net: NaN, fc: NaN, err: '' };
    if (cost === null || target === null) { r.err = 'empty'; return r; }
    if (!(cost > 0) || !isFinite(cost)) { r.err = 'cost'; return r; }
    if (!(target > 0) || !(target < 100)) { r.err = 'target'; return r; }
    if (vat === null || !(vat >= 0) || !(vat <= 100)) { r.err = 'vat'; return r; }
    var k = 1 + vat / 100;
    r.exact = cost / (target / 100) * k;
    r.menu = roundUp(r.exact, mode);
    r.net = r.menu / k;
    r.fc = cost / r.net * 100;
    return r;
  }
  var MSG = {
    empty: 'מלאו את עלות המנה ואת היעד.',
    cost: 'עלות מנה: מספר גדול מ-0, למשל 14.5.',
    target: 'היעד: מספר גדול מ-0 וקטן מ-100.',
    vat: 'מע״מ: מספר בין 0 ל-100, למשל 18.'
  };
  if (typeof module === 'object' && module.exports) module.exports = { priceCalc: priceCalc, roundUp: roundUp, MSG: MSG };
  if (typeof document === 'undefined') return;

  var P = window.mzParseNum;
  var $ = function (id) { return document.getElementById(id); };
  function val(id) { var s = $(id).value.trim(); return s ? P(s) : null; }
  function ils(v) {
    if (!isFinite(v)) return '-';
    var whole = Math.abs(v - Math.round(v)) < 1e-9;
    return v.toLocaleString('he-IL', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }) + ' ₪';
  }
  function pct(v) { return isFinite(v) ? v.toLocaleString('he-IL', { maximumFractionDigits: 1 }) + '%' : '-'; }

  function calc() {
    var mode = document.querySelector('input[name=round]:checked').value;
    var r = priceCalc(val('cost'), val('target'), val('vat'), mode);
    $('o-menu').textContent = ils(r.menu);
    $('o-net').textContent = ils(r.net);
    $('o-fc').textContent = pct(r.fc);
    $('o-say').textContent = isFinite(r.exact) && mode !== 'none'
      ? 'בלי עיגול המחיר הוא ' + ils(r.exact) + ' כולל מע״מ.' : '';
    $('h-price').textContent = r.err ? (r.err === 'empty' ? MSG.empty : window.mzBigMsg(r.err, MSG[r.err])) : '';
    $('h-price').classList.toggle('warn', !!r.err && r.err !== 'empty');
  }
  var form = $('calc');
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('input', calc);
  form.addEventListener('change', calc);
  calc();
})();
