(function () { /* A4: הגנה מהטמעה בדף של אתר אחר (clickjacking). _headers לא עובד ב-GitHub Pages, לכן בקוד. הטמעה באותו מקור (same-origin) נשארת מותרת */
  try { if (window.top === window.self) return; try { void window.top.document; return; } catch (e) { /* מקור אחר: ממשיכים */ } } catch (e) { return; }
  window.__mzFramed = 1;
  var hide = "body>*:not(#mzframe){display:none!important}";
  try { var sh = new CSSStyleSheet(); sh.replaceSync(hide); document.adoptedStyleSheets = [sh]; } catch (e) { document.documentElement.style.visibility = "hidden"; }
  function show() {
    if (document.getElementById("mzframe") || !document.body) return;
    var d = document.createElement("div"), a = document.createElement("a");
    d.id = "mzframe"; d.setAttribute("role", "alert"); d.style.cssText = "position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;background:#000;font:16px/1.5 system-ui,sans-serif;direction:rtl";
    a.href = location.origin + location.pathname; a.target = "_blank"; a.rel = "noopener"; a.textContent = "פתחו באתר";
    a.style.cssText = "color:#000;background:#3DDC97;padding:14px 28px;border-radius:12px;text-decoration:none;font-weight:600";
    d.appendChild(a); document.body.appendChild(d); document.documentElement.style.visibility = "";
  }
  if (document.body) show(); else document.addEventListener("DOMContentLoaded", show);
})();

/* דפי המוצר: אותו מראה שנבחר באפליקציה (rosie-theme: light / auto / dark, ברירת מחדל כהה). לא שומר כלום ולא שולח כלום */
try { var t = localStorage.getItem("rosie-theme"); if (t === "light" || (t === "auto" && matchMedia("(prefers-color-scheme: light)").matches)) document.documentElement.dataset.theme = "light"; } catch (e) {}
