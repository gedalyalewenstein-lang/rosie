// המרת כמויות למטבח: כוס, כף וכפית לגרמים לפי רכיב, °F ו-°C, אונקיות ופאונד. רץ בדפדפן בלבד, לא שולח ולא שומר שום נתון. נטען אחרי calc.js
(function () {
  'use strict';
  var parseNum = typeof mzParseNum === 'function' ? mzParseNum : (typeof window === 'object' && window && window.mzParseNum);

  // הטבלה היחידה: גם המחשבון וגם הטבלה הסטטית בדף (נבנית מכאן ב-seo.py) והבדיקות קוראים אותה.
  // כל שורה בדיוק כמו במקור: ka = 'grams' גרם ל-'amt' 'unit' (כוס/כף/כפית אמריקאיות). fsanz = 'sg' משקל סגולי (גרם למ״ל). 'en' = שם השורה במקור
  /*DATA*/
  var DATA = {
    "src": {
      "ka": {"name": "King Arthur Baking, Ingredient Weight Chart", "url": "https://www.kingarthurbaking.com/learn/ingredient-weight-chart"},
      "fsanz": {"name": "Food Standards Australia New Zealand, Specific gravities (Nutrition Panel Calculator)", "url": "https://www.foodstandards.gov.au/business/labelling/nutrition-panel-calculator/specific-gravities"},
      "nist": {"name": "NIST Handbook 44 (2026), Appendix C: General Tables of Units of Measurement", "url": "https://www.nist.gov/document/2026-nist-handbook-44-appendix-c"},
      "fda": {"name": "FDA, Guidelines for Determining Metric Equivalents of Household Measures", "url": "https://www.fda.gov/food/guidance-documents-regulatory-information-topic/guidance-industry-guidelines-determining-metric-equivalents-household-measures"}
    },
    "ing": [
      {"id": "flour", "he": "קמח לבן", "src": "ka", "en": "All-Purpose Flour", "grams": 120, "amt": 1, "unit": "cup"},
      {"id": "sugar", "he": "סוכר לבן", "src": "ka", "en": "Sugar (granulated white)", "grams": 198, "amt": 1, "unit": "cup"},
      {"id": "brown", "he": "סוכר חום, דחוס", "src": "ka", "en": "Brown sugar (dark or light, packed)", "grams": 213, "amt": 1, "unit": "cup"},
      {"id": "icing", "he": "אבקת סוכר", "src": "ka", "en": "Confectioners' sugar (unsifted)", "grams": 113, "amt": 1, "unit": "cup"},
      {"id": "salt", "he": "מלח שולחן", "src": "ka", "en": "Salt (table)", "grams": 18, "amt": 1, "unit": "tbsp"},
      {"id": "coarse", "he": "מלח גס דחוס, כמו Morton", "src": "ka", "en": "Salt (Kosher, Morton's)", "grams": 16, "amt": 1, "unit": "tbsp"},
      {"id": "flaky", "he": "מלח גס בפתיתים, כמו Diamond Crystal", "src": "ka", "en": "Salt (Kosher, Diamond Crystal)", "grams": 8, "amt": 1, "unit": "tbsp"},
      {"id": "rice", "he": "אורז, לא מבושל", "src": "ka", "en": "Rice (long grain, dry)", "grams": 99, "amt": 0.5, "unit": "cup"},
      {"id": "oil", "he": "שמן צמחי", "src": "fsanz", "en": "Oil, various (not including olive or peanut oil)", "sg": 0.92},
      {"id": "butter", "he": "חמאה", "src": "ka", "en": "Butter", "grams": 113, "amt": 8, "unit": "tbsp"},
      {"id": "water", "he": "מים", "src": "fsanz", "en": "Water", "sg": 1},
      {"id": "milk", "he": "חלב", "src": "fsanz", "en": "Milk, cow, sheep or goat, fluid, extra creamy or regular fat", "sg": 1.03},
      {"id": "honey", "he": "דבש", "src": "fsanz", "en": "Honey", "sg": 1.43},
      {"id": "cocoa", "he": "אבקת קקאו", "src": "ka", "en": "Cocoa (unsweetened)", "grams": 42, "amt": 0.5, "unit": "cup"},
      {"id": "yeast", "he": "שמרים יבשים (אינסטנט)", "src": "ka", "en": "Yeast (instant)", "grams": 9, "amt": 1, "unit": "tbsp"}
    ]
  };
  /*END*/

  // כוס אמריקאית = 8 אונקיות נוזל של 29.5735 מ״ל = 236.6 מ״ל (NIST). כף = 1/16 כוס, כפית = 1/48 כוס
  var US_CUP = 8 * 29.5735295625;
  var OZ = 28.349523125, LB = 453.59237;  // גרם, NIST (מדויק)
  var VOL = { cup: 1, tbsp: 1 / 16, tsp: 1 / 48 };

  // גרם למ״ל לכל רכיב: מהמשקל הסגולי, או מגרמים לנפח האמריקאי שבמקור
  function density(it) {
    return it.sg != null ? it.sg : it.grams / (it.amt * VOL[it.unit] * US_CUP);
  }
  function byId(id) {
    for (var i = 0; i < DATA.ing.length; i++) if (DATA.ing[i].id === id) return DATA.ing[i];
    return null;
  }
  // מ״ל של יחידה לפי גודל הכוס שנבחר (240 כברירת מחדל: כף 15, כפית 5)
  function ml(unit, cup) {
    if (unit === 'ml') return 1;
    return VOL[unit] != null ? VOL[unit] * cup : NaN;
  }
  // כמות ביחידה כלשהי → גרם, ומשם לכל היחידות. unit: cup|tbsp|tsp|ml|g
  function convert(id, qty, unit, cup) {
    var it = byId(id), d = it ? density(it) : NaN;
    if (!it || !(isFinite(qty) && qty >= 0 && qty <= 1e6) || !(cup > 0)) return null;
    var g = unit === 'g' ? qty : qty * ml(unit, cup) * d;
    if (!isFinite(g)) return null;
    var v = g / d;
    return { g: g, ml: v, cup: v / cup, tbsp: v / (cup / 16), tsp: v / (cup / 48) };
  }
  // גרם לכוס, לכף ולכפית: לטבלה ולשאלות
  function perUnit(id, cup) {
    var d = density(byId(id));
    return { cup: d * cup, tbsp: d * cup / 16, tsp: d * cup / 48 };
  }
  function fToC(f) { return (f - 32) / 1.8; }
  function cToF(c) { return c * 1.8 + 32; }
  // משקל: oz|lb|g|kg → כל השאר
  function weight(qty, unit) {
    if (!(isFinite(qty) && qty >= 0 && qty <= 1e7)) return null;
    var g = qty * ({ oz: OZ, lb: LB, g: 1, kg: 1000 })[unit];
    if (!isFinite(g)) return null;
    return { g: g, kg: g / 1000, oz: g / OZ, lb: g / LB };
  }
  // טמפרטורה: מינוס מותר (מקפיא). אותה פונקציה של פענוח, עם סימן
  function parseTemp(s) {
    s = String(s == null ? '' : s).trim();
    var neg = /^[-−]/.test(s);
    var v = parseNum(neg ? s.slice(1) : s);
    return neg ? -v : v;
  }
  // גרם לתצוגה: מתחת ל-10 ספרה אחת אחרי הנקודה, מעל זה גרם שלם
  function roundG(v) { return v < 10 ? Math.round(v * 10) / 10 : Math.round(v); }

  if (typeof module === 'object' && module.exports) module.exports = { DATA: DATA, US_CUP: US_CUP, OZ: OZ, LB: LB, density: density, convert: convert, perUnit: perUnit, fToC: fToC, cToF: cToF, weight: weight, parseTemp: parseTemp, roundG: roundG };
  if (typeof document === 'undefined') return;
  var form = document.getElementById('conv');
  if (!form || !parseNum) return;
  var $ = function (id) { return document.getElementById(id); };
  var n = function (v, d) { return isFinite(v) ? (Math.round(v * Math.pow(10, d)) / Math.pow(10, d) + 0).toLocaleString('he-IL', { maximumFractionDigits: d }) : '-'; };

  // רשימת הרכיבים נבנית מהטבלה (אותה רשימה כמו בטבלה הסטטית)
  var sel = $('c-ing');
  DATA.ing.forEach(function (it) { var o = document.createElement('option'); o.value = it.id; o.textContent = it.he; sel.appendChild(o); });

  function calc() {
    var cup = parseFloat(form.querySelector('input[name=cup]:checked').value);
    var unit = $('c-unit').value;
    var r = convert(sel.value, parseNum($('c-qty').value), unit, cup);
    // תוצאה אחת בולטת: גרם כשמכניסים נפח, כוסות כשמכניסים גרם
    var toVol = unit === 'g';
    $('l-main').textContent = toVol ? 'בכוסות' : 'משקל';
    $('o-main').textContent = !r ? '-' : toVol ? n(r.cup, 2) + ' כוס' : n(roundG(r.g), 1) + ' גרם';
    $('o-sub').textContent = !r ? '-' : (toVol ? n(r.tbsp, 1) + ' כפות · ' + n(r.tsp, 1) + ' כפיות' : n(r.cup, 2) + ' כוס · ' + n(r.tbsp, 1) + ' כפות · ' + n(r.tsp, 1) + ' כפיות') + ' · ' + n(r.ml, 0) + ' מ״ל';
    $('h-c').hidden = !!r;
    var t = parseTemp($('t-qty').value), isF = $('t-unit').value === 'f', tok = isFinite(t) && Math.abs(t) <= 10000;
    var tv = isF ? fToC(t) : cToF(t);
    $('o-t').textContent = tok ? n(tv, Math.abs(tv) < 10 ? 1 : 0) + (isF ? '°C' : '°F') : '-';
    $('h-t').hidden = tok;
    var wu = $('w-unit').value, w = weight(parseNum($('w-qty').value), wu);
    $('o-w').textContent = !w ? '-' : wu === 'g' || wu === 'kg' ? n(w.oz, 2) + ' אונקיות · ' + n(w.lb, 3) + ' פאונד' : n(w.g, w.g < 10 ? 1 : 0) + ' גרם';
    $('h-w').hidden = !!w;
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  // ± : במקלדת המספרים של הטלפון אין מינוס. לחיצה מוסיפה או מורידה את הסימן
  var neg = $('t-neg');
  if (neg) neg.addEventListener('click', function () { var i = $('t-qty'), v = i.value.trim(); i.value = /^[-\u2212]/.test(v) ? v.replace(/^[-\u2212]\s*/, '') : '-' + v; calc(); });
  form.addEventListener('input', calc);
  form.addEventListener('change', calc);
  // קפיצה להערת מקור פותחת את מגירת המקורות
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#s"]');
    var d = document.querySelector('.sources details');
    if (a && d) d.open = true;
  });
  calc();
})();
