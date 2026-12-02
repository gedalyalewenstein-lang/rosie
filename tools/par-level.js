// מחשבון הזמנה מספק (par). רץ בדפדפן בלבד, לא שולח ולא שומר שום נתון. הפענוח מ-calc.js (mzParseNum)
(function () {
  'use strict';
  // קלט: מספר, null = ריק, NaN = לא חוקי. per: 'day' | 'week'. sMode: 'days' | 'pct'.
  // ריק: מלאי קיים, ביטחון וזמן אספקה = 0. אריזה ריקה = בלי עיגול (מזמינים בדיוק את החסר)
  function parCalc(use, per, days, onHand, safety, sMode, pack, lead) {
    var r = { daily: NaN, par: NaN, need: NaN, packs: NaN, order: NaN, err: '' };
    if (use === null || days === null) { r.err = 'empty'; return r; }
    if (onHand === null) onHand = 0;
    if (safety === null) safety = 0;
    if (lead === null) lead = 0;
    if (!(use > 0) || !isFinite(use)) { r.err = 'use'; return r; }
    if (!(days > 0) || !isFinite(days)) { r.err = 'days'; return r; }
    if (!(onHand >= 0) || !isFinite(onHand)) { r.err = 'onhand'; return r; }
    if (!(safety >= 0) || !isFinite(safety) || (sMode === 'pct' && safety > 100)) { r.err = 'safety'; return r; }
    if (pack !== null && (!(pack > 0) || !isFinite(pack))) { r.err = 'pack'; return r; }
    if (!(lead >= 0) || !isFinite(lead)) { r.err = 'lead'; return r; }
    r.daily = per === 'week' ? use / 7 : use;
    var base = r.daily * (days + lead);
    r.par = base + (sMode === 'pct' ? base * safety / 100 : r.daily * safety);
    r.need = r.par - onHand;
    if (r.need <= 1e-9) { r.need = 0; r.packs = 0; r.order = 0; return r; }
    if (pack === null) { r.order = r.need; return r; }  // packs נשאר NaN: אין אריזה
    r.packs = Math.max(1, Math.ceil(r.need / pack - 1e-9));  // חסר משהו = לפחות אריזה אחת, גם כשהאריזה ענקית
    r.order = r.packs * pack;
    return r;
  }
  var MSG = {
    empty: 'מלאו צריכה ממוצעת וימים עד המשלוח הבא.',
    use: 'צריכה: מספר גדול מ-0.',
    days: 'ימים עד המשלוח: מספר גדול מ-0.',
    onhand: 'מלאי קיים: 0 או יותר.',
    safety: 'מלאי ביטחון: 0 או יותר, ובאחוז עד 100.',
    pack: 'יחידות באריזה: מספר גדול מ-0.',
    lead: 'זמן אספקה: 0 ימים או יותר.'
  };
  if (typeof module === 'object' && module.exports) module.exports = { parCalc: parCalc, MSG: MSG };
  if (typeof document === 'undefined') return;

  var P = window.mzParseNum;
  var $ = function (id) { return document.getElementById(id); };
  function val(id) { var s = $(id).value.trim(); return s ? P(s) : null; }
  function n(v) { return isFinite(v) ? v.toLocaleString('he-IL', { maximumFractionDigits: 1 }) : '-'; }

  function calc() {
    var r = parCalc(val('use'), $('per').value, val('days'), val('onhand'), val('safety'), $('smode').value, val('pack'), val('lead'));
    var pack = val('pack'), have = val('onhand') || 0;
    var main = '-', say = '';
    if (!r.err) {
      if (r.order === 0) {
        main = '0';
        say = 'יש מספיק במלאי עד המשלוח הבא, לא צריך להזמין עכשיו.';
      } else {
        var packs = r.packs === 1 ? 'אריזה אחת' : n(r.packs) + ' אריזות';
        main = isFinite(r.packs) ? packs : n(r.order);
        say = 'רמת par ' + n(r.par) + ' פחות ' + n(have) + ' במלאי = ' + n(r.need) +
          (isFinite(r.packs) ? ', כלומר ' + packs + ' של ' + n(pack) + ' (' + n(r.order) + ').' : '.');
      }
    }
    $('o-order').textContent = main;
    $('o-par').textContent = n(r.par);
    $('o-say').textContent = say;
    $('h-par').textContent = r.err ? (r.err === 'empty' ? MSG.empty : window.mzBigMsg(r.err, MSG[r.err])) : '';
    $('h-par').classList.toggle('warn', !!r.err && r.err !== 'empty');
  }
  var form = $('calc');
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('input', calc);
  form.addEventListener('change', calc);
  calc();
})();
