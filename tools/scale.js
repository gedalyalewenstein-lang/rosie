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

  // מקדם = כמה חומר גלם יש ÷ חומר הגלם במתכון. מתחת ל-0.001 התוצאה מתעגלת ל"× 0": לא חוקי (MIN_F)
  var MIN_F = 0.001;
  function factor(from, to) {
    var f = isFinite(from) && isFinite(to) && from > 0 && to > 0 ? to / from : NaN;
    return f >= MIN_F ? f : NaN;
  }

  /* חומר גלם (כמו באפליקציה, 2.16.3): רכיבים במשקל (ק״ג/גרם) שכל אחד מהם לפחות 10% מכל המשקל במתכון.
     אין משקל → אותו כלל בנפח. הסך: ק״ג וגרם יחד, בגרם (חומר גלם ביחידה אחרת לא נספר). אין משקל ואין נפח → היחידה של הראשון.
     "לפי גרם הכל": נוזל שנכתב בגרם הוא משקל לכל דבר. לא ממירים גרם למ״ל */
  var KIND = { g: ['w', 1], kg: ['w', 1000], ml: ['v', 1], l: ['v', 1000] };
  function guessBase(ps) {
    for (var j = 0; j < 2; j++) {
      var kd = j ? 'v' : 'w', m = [], tot = 0;
      ps.forEach(function (p, i) { var k = p && p.ok && KIND[p.unit]; if (k && k[0] === kd) { m.push(i); tot += p.qty * k[1]; } });
      if (tot > 0) return m.filter(function (i) { return ps[i].qty * KIND[ps[i].unit][1] >= tot * 0.1; });
    }
    return [];
  }
  function baseOf(ps, idx) {
    idx = idx.filter(function (i) { return ps[i] && ps[i].ok; });
    if (!idx.length) return null;
    var k0 = null, tot = 0;
    idx.forEach(function (i) { if (!k0 && KIND[ps[i].unit]) k0 = KIND[ps[i].unit][0]; });
    if (k0) {
      idx.forEach(function (i) { var k = KIND[ps[i].unit]; if (k && k[0] === k0) tot += ps[i].qty * k[1]; });
      return { idx: idx, unit: k0 === 'w' ? 'g' : 'ml', tot: tot };
    }
    var u0 = ps[idx[0]].unit;
    idx.forEach(function (i) { if (ps[i].unit === u0) tot += ps[i].qty; });
    return { idx: idx, unit: u0, tot: tot };
  }
  // שורות הטקסט (בלי ריקות). marks: מערך true/false לפי השורות, או בלי = ניחוש
  function lines(text) {
    return String(text || '').split(/\r?\n/).map(parseLine).filter(Boolean);
  }
  function marksOf(ps, marks) {
    var g = guessBase(ps);
    return ps.map(function (p, i) { return !!(p.ok && (marks && typeof marks[i] === 'boolean' ? marks[i] : g.indexOf(i) >= 0)); });
  }
  // have: כמה חומר גלם יש (ביחידה של הבסיס: גרם, מ״ל או היחידה של הרכיב). ריק/undefined = כמו במתכון (× 1). לא חוקי = NaN
  function byBase(text, have, marks) {
    var ps = lines(text), mk = marksOf(ps, marks), idx = [];
    mk.forEach(function (b, i) { if (b) idx.push(i); });
    var B = baseOf(ps, idx), f = NaN;
    if (B && B.tot > 0) f = have == null ? 1 : factor(B.tot, have);
    var rows = scale(text, f).map(function (o, i) {
      o.base = mk[i];
      if (o.ok && B && B.tot > 0 && !o.base) o.per = tidy(ps[i].qty / B.tot * (KIND[B.unit] ? 1000 : 1), ps[i].unit);
      return o;
    });
    // סך הרכיבים: רק כשכל השורות עם כמות הן במשקל
    var w = 0, all = ps.some(function (p) { return p.ok; });
    ps.forEach(function (p) { if (p.ok) { var k = KIND[p.unit]; if (k && k[0] === 'w') w += p.qty * k[1]; else all = false; } });
    return { rows: rows, base: B, marks: mk, f: f, total: all && isFinite(f) ? tidy(w * f, 'g') : null };
  }

  // הכול בגרם, כמו במטבח: 2.45 ק״ג → 2450 גרם, 2 ליטר → 2000 מ״ל. בלי מעבר חזרה לק״ג או לליטר
  function tidy(qty, unit) {
    if (unit === 'kg') return { qty: qty * 1000, unit: 'g' };
    if (unit === 'l') return { qty: qty * 1000, unit: 'ml' };
    return { qty: qty, unit: unit };
  }

  // grp: false = בלי פסיק אלפים (גרם ומ״ל: 2450, כמו שכותבים במטבח, ו"1,5" לא מתבלבל)
  function fmtNum(v, max, grp) {
    return (Math.round(v * Math.pow(10, max)) / Math.pow(10, max)).toLocaleString('he-IL', { maximumFractionDigits: max, useGrouping: grp !== false });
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
    if (qty > 0 && qty < 0.1 && unit !== 'kg' && unit !== 'l') return String(+qty.toPrecision(2));
    if (unit === 'g' || unit === 'ml') return fmtNum(qty, qty < 10 ? 1 : 0, false);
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

  if (typeof module === 'object' && module.exports) module.exports = { MIN_F: MIN_F, parseQty: parseQty, parseLine: parseLine, factor: factor, guessBase: guessBase, baseOf: baseOf, byBase: byBase, unitName: unitName, tidy: tidy, scale: scale, fmtQty: fmtQty, lineText: lineText, flag: flag };
  if (typeof document === 'undefined') return;
  var form = document.getElementById('scale');
  if (!form || !parseNum) return;
  var $ = function (id) { return document.getElementById(id); };
  var HELP0 = $('o-help').textContent, big = window.mzIsBig || function () { return false; };
  var mine = {};  // סימונים שהמשתמש שינה, לפי טקסט השורה. השאר: ניחוש
  // כמות בתוך שורה בעברית מבודדת משמאל לימין: "1½" לא מתהפך ל-"½1"
  function iso(raw) { return raw.replace(/\d*[\d,.\/ ]*[\d½¼¾⅓⅔⅛⅜⅝⅞]/, function (q) { var m = q.match(/^(\s*)([\s\S]*?)(\s*)$/); return m[1] + '\u2066' + m[2] + '\u2069' + m[3]; }); }
  function qtyEl(qty, unit, tail) {
    var f = document.createDocumentFragment(), q = document.createElement('bdi');
    q.dir = 'ltr'; q.textContent = fmtQty(qty, unit); f.appendChild(q);
    f.appendChild(document.createTextNode(' ' + [unitName(qty, unit), tail].filter(Boolean).join(' ')));
    return f;
  }
  function bu(B) { return B.unit ? UNIT_HE[B.unit] : 'יחידות'; }
  function marks(ps) { return ps.map(function (p) { return Object.prototype.hasOwnProperty.call(mine, p.raw) ? mine[p.raw] : undefined; }); }

  // רשימת הסימון נבנית מחדש רק כשהטקסט משתנה (סימון לא מאבד פוקוס)
  function paintMarks() {
    var ps = lines($('ing').value), mk = marksOf(ps, marks(ps)), ul = $('marks');
    ul.textContent = '';
    ps.forEach(function (p, i) {
      if (!p.ok) return;
      var li = document.createElement('li'), l = document.createElement('label'), c = document.createElement('input'), sp = document.createElement('span');
      c.type = 'checkbox'; c.checked = mk[i]; c.setAttribute('data-raw', p.raw);
      sp.textContent = iso(p.raw);
      l.appendChild(c); l.appendChild(sp); li.appendChild(l); ul.appendChild(li);
    });
    $('marks-box').hidden = !ul.children.length;
  }

  function calc() {
    var ps = lines($('ing').value), hv = $('have').value.trim(), have = hv ? parseNum(hv) : undefined;
    var R = byBase($('ing').value, have, marks(ps)), B = R.base, f = R.f;
    $('have-u').textContent = B ? bu(B) : 'גרם';
    $('have').placeholder = B && B.tot > 0 ? fmtNum(B.tot, KIND[B.unit] ? 1 : 3, false) : '';
    var tiny = B && have > 0 && have / B.tot < MIN_F;
    $('o-help').textContent = !ps.some(function (p) { return p.ok; }) ? 'לא זוהתה כמות באף שורה.' : !B ? 'סמנו לפחות רכיב אחד כחומר גלם.' : big(hv) ? 'מספר גדול מדי.' : tiny ? 'המקדם קטן מדי. בדקו את הכמויות.' : HELP0;
    $('o-f').textContent = isFinite(f) ? '× ' + fmtNum(f, 3) : '-';
    var st = $('o-base'); st.textContent = '';
    if (B && isFinite(f)) {
      st.appendChild(document.createTextNode(hv ? 'לפי ' : 'במתכון '));
      var t = tidy(B.tot * f, B.unit); st.appendChild(qtyEl(t.qty, t.unit, 'חומר גלם'));
    }
    st.hidden = !st.firstChild;
    $('o-totw').hidden = !R.total;
    $('o-tot').textContent = '';
    if (R.total) $('o-tot').appendChild(qtyEl(R.total.qty, R.total.unit));
    var ul = $('o-list'), per = B ? 'לכל ' + (KIND[B.unit] ? 1000 : 1) + ' ' + bu(B) + ': ' : '';
    ul.textContent = '';
    R.rows.forEach(function (o) {
      var li = document.createElement('li'), b = document.createElement('b');
      if (o.ok) {
        b.appendChild(qtyEl(o.qty, o.unit, o.name)); li.appendChild(b);
        var was = document.createElement('span'); was.className = 'was'; was.textContent = 'היה: ' + iso(o.raw); li.appendChild(was);
        var k = document.createElement('span'); k.className = 'was';
        if (o.base) k.textContent = 'חומר גלם';
        else if (o.per) { k.appendChild(document.createTextNode(per)); k.appendChild(qtyEl(o.per.qty, o.per.unit)); }
        if (k.firstChild) li.appendChild(k);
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
    $('o-empty').hidden = R.rows.length > 0;
    $('o-help').hidden = isFinite(f) || !R.rows.length;
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('input', function (e) { if (e.target.id === 'ing') paintMarks(); calc(); });
  form.addEventListener('change', function (e) {
    var raw = e.target.getAttribute && e.target.getAttribute('data-raw');
    if (raw != null) mine[raw] = e.target.checked;
    calc();
  });
  paintMarks();
  calc();
})();
