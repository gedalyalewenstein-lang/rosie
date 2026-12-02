// מחשבון ציר מלח ומליחה יבשה. רץ בדפדפן בלבד, לא שולח ולא שומר שום נתון. נטען אחרי calc.js (mzParseNum)
(function () {
  'use strict';
  var parseNum = typeof mzParseNum === 'function' ? mzParseNum : (typeof window === 'object' && window && window.mzParseNum);

  // ציר רטוב. ליטר מים = 1,000 גרם.
  // basis 'water' (ברירת מחדל, כמו בכתבה על מלח): האחוז ממשקל המים. 5% = 50 גרם לליטר
  // basis 'total': האחוז מכל התמיסה (מים + מלח + סוכר). המים הם 100 פחות שני האחוזים
  // אחוז סוכר חסר (null) = 0, לא חוקי (NaN) = שגיאה. קלט לא חוקי: ok=false וסיבה קצרה, בלי מספרים
  function brine(liters, saltPct, sugarPct, basis) {
    if (sugarPct == null) sugarPct = 0;
    if (!(isFinite(liters) && liters > 0 && liters <= 100000)) return { ok: false, why: 'liters' };
    if (!(isFinite(saltPct) && saltPct > 0 && saltPct < 100)) return { ok: false, why: 'salt' };
    if (!(sugarPct >= 0 && sugarPct < 100)) return { ok: false, why: 'sugar' };
    var water = liters * 1000, salt, sugar;
    if (basis === 'total') {
      if (saltPct + sugarPct >= 100) return { ok: false, why: 'sum' };
      var total = water / (1 - (saltPct + sugarPct) / 100);
      salt = total * saltPct / 100; sugar = total * sugarPct / 100;
    } else {
      salt = water * saltPct / 100; sugar = water * sugarPct / 100;
    }
    return { ok: true, water: water, salt: salt, sugar: sugar, total: water + salt + sugar };
  }

  // מליחה יבשה: אחוז ממשקל המוצר. 0.7% על 2 ק״ג = 14 גרם
  function dry(kg, saltPct, sugarPct) {
    if (sugarPct == null) sugarPct = 0;
    if (!(isFinite(kg) && kg > 0 && kg <= 100000)) return { ok: false, why: 'kg' };
    if (!(isFinite(saltPct) && saltPct > 0 && saltPct < 100)) return { ok: false, why: 'salt' };
    if (!(sugarPct >= 0 && sugarPct < 100)) return { ok: false, why: 'sugar' };
    var g = kg * 1000;
    return { ok: true, product: g, salt: g * saltPct / 100, sugar: g * sugarPct / 100 };
  }

  // גרמים לתצוגה: עד 100 גרם ספרה אחת אחרי הנקודה, מעל זה גרם שלם, מ-1,000 גרם בק״ג
  function grams(v) {
    if (!isFinite(v)) return '-';
    if (v >= 1000) return (Math.round(v / 10) / 100).toLocaleString('he-IL', { maximumFractionDigits: 2 }) + ' ק״ג';
    var r = v < 100 ? Math.round(v * 10) / 10 : Math.round(v);
    return r.toLocaleString('he-IL', { maximumFractionDigits: 1 }) + ' גרם';
  }

  if (typeof module === 'object' && module.exports) module.exports = { brine: brine, dry: dry, grams: grams };
  if (typeof document === 'undefined') return;
  var form = document.getElementById('brine');
  if (!form || !parseNum) return;
  var $ = function (id) { return document.getElementById(id); };
  var HELP = {
    liters: 'הכניסו כמות מים בליטרים, גדולה מ-0.',
    kg: 'הכניסו משקל מוצר בק״ג, גדול מ-0.',
    salt: 'הכניסו אחוז מלח גדול מ-0 וקטן מ-100.',
    sugar: 'אחוז סוכר: ריק, 0 או מספר קטן מ-100.',
    sum: 'מלח וסוכר יחד חייבים להיות פחות מ-100%.'
  };

  function mode() { return form.querySelector('input[name=mode]:checked').value; }

  function chips() {
    var v = parseNum($('pct').value);
    form.querySelectorAll('.chips button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(isFinite(v) && Math.abs(parseFloat(b.dataset.v) - v) < 1e-9));
    });
  }

  function calc() {
    var wet = mode() === 'wet';
    var basis = form.querySelector('input[name=basis]:checked').value;
    $('wet').hidden = !wet; $('dry').hidden = wet; form.querySelector('details.opt').hidden = !wet;
    form.querySelectorAll('.chips').forEach(function (c) { c.hidden = c.dataset.mode !== (wet ? 'wet' : 'dry'); });
    var sug = $('sugar').value.trim() === '' ? 0 : parseNum($('sugar').value);
    var r = wet ? brine(parseNum($('liters').value), parseNum($('pct').value), sug, basis)
                : dry(parseNum($('kg').value), parseNum($('pct').value), sug);
    $('o-salt').textContent = r.ok ? grams(r.salt) : '-';
    var sub = [];
    if (r.ok && r.sugar > 0) sub.push('סוכר ' + grams(r.sugar));
    if (r.ok && wet) sub.push('משקל הציר ' + grams(r.total));
    sub.push(wet ? (basis === 'total' ? 'אחוז מהמשקל הכולל' : 'אחוז ממשקל המים') : 'אחוז ממשקל המוצר');
    $('o-sub').textContent = sub.join(' · ');
    $('o-help').hidden = r.ok;
    var fid = { liters: 'liters', kg: 'kg', salt: 'pct', sugar: 'sugar' }[r.why], fv = fid ? String($(fid).value).trim() : '';
    var big = fid && (window.mzIsBig(fv) || (r.why === 'liters' || r.why === 'kg') && parseNum(fv) > 100000);
    $('o-help').textContent = r.ok ? '' : big ? 'מספר גדול מדי.' : HELP[r.why];
    chips();
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('input', calc);
  form.addEventListener('change', function (e) {
    // מעבר בין ציר למליחה יבשה: אחוז ברירת מחדל שמתאים לשיטה
    if (e.target.name === 'mode') $('pct').value = mode() === 'wet' ? '5' : '0.7';
    calc();
  });
  form.querySelectorAll('.chips button').forEach(function (b) {
    b.addEventListener('click', function () { $('pct').value = b.dataset.v; calc(); });
  });
  calc();
})();
