/* מיזו · ספריית המטבח. תוכן עניינים חי ונפילה אחורה לאנימציות גלילה. בלי ספריות.
   פרטיות: הקובץ לא שומר דבר (בלי עוגיות, localStorage או מדידה) ולא שולח בקשות רשת. */
(function () {
  "use strict";
  var d = document, root = d.documentElement;
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var sda = window.CSS && CSS.supports && CSS.supports("animation-timeline: scroll()");

  /* 1. תוכן עניינים צדדי לכתבה: נבנה מכותרות הפרקים */
  var heads = [].slice.call(d.querySelectorAll("article > h2[id]"));
  var links = [];
  if (heads.length > 2) {
    var nav = d.createElement("nav");
    nav.className = "rail";
    nav.setAttribute("aria-label", "פרקים בכתבה");
    var label = d.createElement("p");
    label.textContent = "בכתבה הזאת";
    var ol = d.createElement("ol");
    heads.forEach(function (h) {
      var n = h.querySelector(".n");
      var t = (h.textContent || "").replace(n ? n.textContent : "", "").trim();
      var li = d.createElement("li"), a = d.createElement("a");
      a.href = "#" + h.id;
      a.textContent = t;
      li.appendChild(a);
      ol.appendChild(li);
      links.push(a);
    });
    nav.appendChild(label);
    nav.appendChild(ol);
    /* בתוך main, לפני הכתבה: כך סדר הטאב הוא כותרת, פרקים, כתבה, ולא אחרי הפוטר */
    var art = d.querySelector("main article");
    if (art) art.parentNode.insertBefore(nav, art); else d.body.appendChild(nav);
  }
  /* בספרייה: הצ׳יפים העליונים מסמנים את החלק שקוראים עכשיו */
  if (!links.length) {
    [].forEach.call(d.querySelectorAll(".toc a[href^='#']"), function (a) {
      var el = d.getElementById(a.getAttribute("href").slice(1));
      if (el) { heads.push(el); links.push(a); }
    });
  }
  if (links.length && "IntersectionObserver" in window) {
    var cur = -1;
    var mark = function (i) {
      if (i === cur) return;
      cur = i;
      links.forEach(function (a, j) {
        if (j === i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
    };
    var pick = function () {
      var line = innerHeight * 0.35, best = -1;
      for (var i = 0; i < heads.length; i++) {
        if (heads[i].getBoundingClientRect().top <= line) best = i; else break;
      }
      mark(best);
    };
    var io = new IntersectionObserver(pick, { rootMargin: "0px 0px -50% 0px" });
    heads.forEach(function (h) { io.observe(h); });
    addEventListener("scroll", function () { if (!pick.q) { pick.q = 1; requestAnimationFrame(function () { pick.q = 0; pick(); }); } }, { passive: true });
    pick();
  }

  /* 1ב. מגירת המקורות: קפיצה להערה (לחיצה או כתובת עם #sN) פותחת אותה ומגיעה למקור */
  var drawer = d.querySelector("details.src");
  if (drawer) {
    var reveal = function (id, scroll) {
      var el = /^s\d+$/.test(id) && d.getElementById(id);
      if (!el || !drawer.contains(el)) return;
      var was = drawer.open;
      drawer.open = true;
      if (scroll || !was) el.scrollIntoView({ block: "center" });
    };
    d.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#s"]');
      if (a) reveal(a.getAttribute("href").slice(1), false);
    });
    var fromHash = function () { reveal(location.hash.slice(1), true); };
    addEventListener("hashchange", fromHash);
    fromHash();
  }

  if (still || sda) return;

  /* 2. דפדפן בלי scroll-driven animations: רקע ופס התקדמות לפי --sp */
  root.classList.add("nosda");
  var ticking = false;
  var upd = function () {
    ticking = false;
    var max = root.scrollHeight - innerHeight;
    root.style.setProperty("--sp", max > 0 ? Math.min(1, Math.max(0, scrollY / max)).toFixed(4) : "0");
  };
  addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
  addEventListener("resize", upd, { passive: true });
  upd();

  /* 3. חשיפה עדינה של רכיבים שמתחת לקפל */
  if (!("IntersectionObserver" in window)) return;
  var sel = "article>h2,article>h3,.pull,.box,.tbl,.timeline li,.sources,.cta,.cards li,.shelf";
  var rio = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); rio.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px" });
  [].forEach.call(d.querySelectorAll(sel), function (el) {
    if (el.getBoundingClientRect().top > innerHeight) { el.classList.add("rv"); rio.observe(el); }
  });
})();
