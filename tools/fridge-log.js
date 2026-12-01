// יומן טמפרטורות מקרר להדפסה. בונה טבלה בדפדפן בלבד, לא שולח ולא שומר שום נתון
(function () {
  'use strict';
  var MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  var WD = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  // 12 חודשים: החודש הקודם, הנוכחי ו-10 הבאים. m מ-0 עד 11
  function monthList(y, m) {
    var out = [];
    for (var i = -1; i <= 10; i++) {
      var d = new Date(y, m + i, 1);
      out.push({ y: d.getFullYear(), m: d.getMonth(), label: MONTHS[d.getMonth()] + ' ' + d.getFullYear() });
    }
    return out;
  }
  // יום לכל תאריך בחודש: מספר, יום בשבוע ותווית "1.12". checks מחוץ ל-1 עד 3 = 2
  function logDays(y, m, checks) {
    var n = new Date(y, m + 1, 0).getDate(), out = [];
    var c = checks === 1 || checks === 2 || checks === 3 ? checks : 2;
    for (var d = 1; d <= n; d++) out.push({ day: d, wd: WD[new Date(y, m, d).getDay()], label: d + '.' + (m + 1), checks: c });
    return out;
  }
  if (typeof module === 'object' && module.exports) module.exports = { monthList: monthList, logDays: logDays };
  if (typeof document === 'undefined') return;

  var $ = function (id) { return document.getElementById(id); };
  var now = new Date(), list = monthList(now.getFullYear(), now.getMonth());
  list.forEach(function (o, i) {
    var op = document.createElement('option');
    op.value = String(i);
    op.textContent = o.label;
    if (i === 1) op.selected = true;
    $('month').appendChild(op);
  });

  function build() {
    var mo = list[+$('month').value] || list[1];
    var checks = +document.querySelector('input[name=checks]:checked').value;
    var name = $('fname').value.trim() || 'מקרר';
    var days = logDays(mo.y, mo.m, checks);
    $('s-title').textContent = 'יומן טמפרטורות: ' + name;  // textContent בלבד: שם שהוקלד לא נכנס כ-HTML
    $('s-month').textContent = 'חודש: ' + mo.label;
    var table = $('s-table');
    table.querySelectorAll('tbody').forEach(function (t) { t.remove(); });
    var frag = document.createDocumentFragment();
    days.forEach(function (d) {
      var tb = document.createElement('tbody');  // tbody לכל יום: יום לא נחתך בין שני דפים
      for (var k = 0; k < d.checks; k++) {
        var tr = document.createElement('tr');
        if (k === 0) {
          var th = document.createElement('th');
          th.scope = 'row';
          th.rowSpan = d.checks;
          th.textContent = d.wd + ' ' + d.label;
          tr.appendChild(th);
        }
        for (var j = 0; j < 4; j++) tr.appendChild(document.createElement('td'));
        tb.appendChild(tr);
      }
      frag.appendChild(tb);
    });
    table.appendChild(frag);
    var pages = Math.ceil(days.length * checks / 34);  // נמדד ב-PDF של A4: 31 שורות = דף 1, 62 = 2, 93 = 3
    $('o-sum').textContent = days.length + ' ימים, ' + days.length * checks + ' שורות. ' + (pages === 1 ? 'דף A4 אחד.' : pages + ' דפי A4.');
  }
  var form = $('calc');
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('input', build);
  form.addEventListener('change', build);
  $('print').addEventListener('click', function () { build(); window.print(); });
  $('preview').addEventListener('click', function () {
    var open = $('sheet').hidden;
    $('sheet').hidden = !open;
    this.setAttribute('aria-expanded', String(open));
    this.textContent = open ? 'סגירת התצוגה המקדימה' : 'תצוגה מקדימה';
    if (open) $('sheet').scrollIntoView({ block: 'start' });
  });
  build();
})();
