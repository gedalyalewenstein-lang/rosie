// הגדלה והקטנה של מתכון. רץ בדפדפן בלבד, לא שולח ולא שומר שום נתון. נטען אחרי calc.js (mzParseNum)
(function () {
  'use strict';
  var parseNum = typeof mzParseNum === 'function' ? mzParseNum : (typeof window === 'object' && window && window.mzParseNum);

  var FRAC = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875 };
  // יחידות: מפתח קנוני, סוג (משקל/נפח/כף/כמות) והכפלה ליחידת הבסיס (גרם או מ״ל)
  var UNITS = [
    [/^(?:ק"ג|ק״ג|ק''ג|קג|קילו|קילוגרם|kg)$/i, 'kg'],
    [/^(?:גרם|גר'|גר׳|גר|ג'|ג׳|ג|g|gr)$/i, 'g'],
    [/^(?:מ"ל|מ״ל|מ''ל|מל|ml)$/i, 'ml'],
    [/^(?:ליטר|ליטרים|ל'|ל׳|l)$/i, 'l'],
    [/^(?:כוס|כוסות)$/, 'cup'],
    [/^(?:כף|כפות)$/, 'tbsp'],
    [/^(?:כפית|כפיות)$/, 'tsp']
  ];
  var UNIT_HE = { g: 'גרם', kg: 'ק״ג', ml: 'מ״ל', l: 'ליטר', cup: 'כוס', tbsp: 'כף', tsp: 'כפית' };
  var UNIT_PL = { cup: 'כוסות', tbsp: 'כפות', tsp: 'כפיות' };

  // כמות: "600", "1,5", "1,000", "1/2", "1 1/2", "1½", "½". לא חוקי: NaN
  function parseQty(s) {
    s = String(s == null ? '' : s).trim();
    var m = s.match(/^(\d+)?\s*([½¼¾⅓⅔⅛⅜⅝⅞])$/);
    if (m) return (m[1] ? parseInt(m[1], 10) : 0) + FRAC[m[2]];
    m = s.match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/);
    if (m) {
      var d = parseInt(m[3], 10);
      if (!d) return NaN;
      return (m[1] ? parseInt(m[1], 10) : 0) + parseInt(m[2], 10) / d;
    }
    return parseNum(s);
  }

  var QTY = '(\\d+\\s+\\d+\\s*/\\s*\\d+|\\d+\\s*/\\s*\\d+|\\d*\\s*[½¼¾⅓⅔⅛⅜⅝⅞]|\\d[\\d,]*(?:\\.\\d+)?)';
  function unitOf(w) {
    for (var i = 0; i < UNITS.length; i++) if (UNITS[i][0].test(w)) return UNITS[i][1];
    return '';
  }

  // שורה: "כמות יחידה שם" (גם "שם כמות יחידה"). יחידה לא מוכרת נשארת חלק מהשם ("2 ביצים", "3 שיני שום")
  function parseLine(line) {
    var s = String(line).replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var m = s.match(new RegExp('^' + QTY + '(?:\\s*([^\\s\\d]+))?(?:\\s+(.*))?$'));
    var q, u = '', name = '';
    if (m) {
      q = parseQty(m[1]);
      u = m[2] ? unitOf(m[2]) : '';
      name = u ? (m[3] || '') : [m[2] || '', m[3] || ''].join(' ').trim();
    } else {
      m = s.match(new RegExp('^(.*?)\\s+' + QTY + '(?:\\s*([^\\s\\d]+))?$'));
      if (m && (!m[3] || unitOf(m[3]))) { name = m[1]; q = parseQty(m[2]); u = m[3] ? unitOf(m[3]) : ''; }
    }
    if (!m || !isFinite(q) || q <= 0) return { raw: s, ok: false };
    return { raw: s, ok: true, qty: q, unit: u, name: name.trim() };
  }

  // מקדם = הכמות שצריך ÷ הכמות שהמתכון מניב. מתחת ל-0.001 התוצאה מתעגלת ל"× 0": לא חוקי (MIN_F)
  var MIN_F = 0.001;
  function factor(from, to) {
    var f = isFinite(from) && isFinite(to) && from > 0 && to > 0 ? to / from : NaN;
    return f >= MIN_F ? f : NaN;
  }

  // יחידה סבירה: 1,500 גרם → 1.5 ק״ג, 0.4 ק״ג → 400 גרם, 1,200 מ״ל → 1.2 ליטר
  function tidy(qty, unit) {
    if (unit === 'kg') { qty *= 1000; unit = 'g'; }
    if (unit === 'l') { qty *= 1000; unit = 'ml'; }
    if (unit === 'g' && qty >= 1000) return { qty: qty / 1000, unit: 'kg' };
    if (unit === 'ml' && qty >= 1000) return { qty: qty / 1000, unit: 'l' };
    return { qty: qty, unit: unit };
  }

  function fmtNum(v, max) {
    return (Math.round(v * Math.pow(10, max)) / Math.pow(10, max)).toLocaleString('he-IL', { maximumFractionDigits: max });
  }
  // כוס, כף, כפית ויחידות: רבע, שליש, חצי כשהמספר קרוב אליהם
  function fmtFrac(v) {
    var w = Math.floor(v + 1e-9), r = v - w, G = [[0, ''], [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾'], [1, '']];
    for (var i = 0; i < G.length; i++) {
      if (Math.abs(r - G[i][0]) < 0.01) {
        if (G[i][0] === 1) return String(w + 1);
        return (w ? String(w) : '') + G[i][1] || '0';
      }
    }
    return fmtNum(v, 2);
  }
  function fmtQty(qty, unit) {
    if (unit === 'g' || unit === 'ml') return fmtNum(qty, qty < 100 ? 1 : 0);
    if (unit === 'kg' || unit === 'l') return fmtNum(qty, 2);
    return fmtFrac(qty);
  }
  function unitName(qty, unit) {
    if (!unit) return '';
    return qty > 1 && UNIT_PL[unit] ? UNIT_PL[unit] : UNIT_HE[unit];
  }

  // מלח ותבלינים: מתחילים מכ-80% (כמו בכתבה). חומרי התפחה ומקריש: לבדוק בבאץ' בגודל שנבדק
  var SPICE = /(?:^|[\s(])[והב]?(?:מלח|תבלין|תבלינים|כמון|פפריקה|קארי|כורכום|זעתר|הריסה|סחוג|צ'ילי|צ׳ילי|פלפל (?:שחור|לבן|חריף|גרוס)|פלפל$)(?=$|[\s,.)])/;
  var RISE = /(?:^|[\s(])[והב]?(?:שמרים|אבקת אפייה|ג'לטין|ג׳לטין|עמילן)(?=$|[\s,.)])/;
  function flag(name) {
    if (SPICE.test(name)) return 'spice';
    if (RISE.test(name)) return 'rise';
    return '';
  }

  function scale(text, f) {
    var out = [];
    String(text || '').split(/\r?\n/).forEach(function (line) {
      var p = parseLine(line);
      if (!p) return;
      if (!p.ok || !isFinite(f)) { out.push({ raw: p.raw, ok: false, parsed: p.ok }); return; }
      var t = tidy(p.qty * f, p.unit), st = flag(p.name), o = { raw: p.raw, ok: true, qty: t.qty, unit: t.unit, name: p.name, flag: st };
      if (st === 'spice') { var s = tidy(p.qty * f * 0.8, p.unit); o.start = s; }
      out.push(o);
    });
    return out;
  }

  function lineText(o) {
    return [fmtQty(o.qty, o.unit), unitName(o.qty, o.unit), o.name].filter(Boolean).join(' ');
  }

  if (typeof module === 'object' && module.exports) module.exports = { MIN_F: MIN_F, parseQty: parseQty, parseLine: parseLine, factor: factor, tidy: tidy, scale: scale, fmtQty: fmtQty, lineText: lineText, flag: flag };
  if (typeof document === 'undefined') return;
  var form = document.getElementById('scale');
  if (!form || !parseNum) return;
  var $ = function (id) { return document.getElementById(id); };
  var HELP0 = $('o-help').textContent, big = window.mzIsBig || function () { return false; };

  function calc() {
    var byF = form.querySelector('input[name=by]:checked').value === 'f';
    $('by-q').hidden = byF; $('by-f').hidden = !byF;
    var f = byF ? parseNum($('fac').value) : factor(parseNum($('from').value), parseNum($('to').value));
    if (!(f >= MIN_F) || !isFinite(f)) f = NaN;
    var ids = byF ? ['fac'] : ['from', 'to'], a = parseNum($('from').value), b = parseNum($('to').value);
    var tiny = byF ? parseNum($('fac').value) > 0 && parseNum($('fac').value) < MIN_F : a > 0 && b > 0 && b / a < MIN_F;
    $('o-help').textContent = ids.some(function (i) { return big($(i).value); }) ? 'מספר גדול מדי.' : tiny ? 'המקדם קטן מדי. בדקו את הכמויות.' : HELP0;
    $('o-f').textContent = isFinite(f) ? '× ' + fmtNum(f, 3) : '-';
    var rows = scale($('ing').value, f), ul = $('o-list');
    ul.textContent = '';
    rows.forEach(function (o) {
      var li = document.createElement('li');
      var b = document.createElement('b');
      if (o.ok) {
        // הכמות מבודדת בכיוון שמאל לימין: "1½" לא מתהפך ל-"½1" בתוך שורה בעברית
        var q = document.createElement('bdi'); q.dir = 'ltr'; q.textContent = fmtQty(o.qty, o.unit);
        b.appendChild(q);
        b.appendChild(document.createTextNode(' ' + [unitName(o.qty, o.unit), o.name].filter(Boolean).join(' ')));
        li.appendChild(b);
        var was = document.createElement('span'); was.className = 'was'; was.textContent = 'היה: ' + o.raw.replace(/\d*[\d,.\/ ]*[\d½¼¾⅓⅔⅛⅜⅝⅞]/, function (q) { return '\u2066' + q.trim() + '\u2069'; }); li.appendChild(was);
        if (o.flag) {
          var n = document.createElement('span'); n.className = 'tip';
          n.textContent = o.flag === 'spice' ? 'להתחיל מכ-\u2066' + fmtQty(o.start.qty, o.start.unit) + '\u2069 ' + unitName(o.start.qty, o.start.unit) + ' ולהשלים בטעימה' : 'לבדוק בבאץ׳ בגודל שנבדק';
          li.appendChild(n);
        }
      } else {
        b.textContent = isFinite(f) ? o.raw : '-';
        li.appendChild(b);
        if (isFinite(f) && !o.parsed) { var x = document.createElement('span'); x.className = 'tip warn'; x.textContent = 'לא זוהתה כמות, השורה לא שונתה'; li.appendChild(x); }
      }
      ul.appendChild(li);
    });
    $('o-empty').hidden = rows.length > 0;
    $('o-help').hidden = isFinite(f);
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('input', calc);
  form.addEventListener('change', calc);
  calc();
})();
