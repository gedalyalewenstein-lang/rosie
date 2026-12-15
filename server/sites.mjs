// רשימת המסעדות לשרת ההתראות (notify.yml): שתי המסעדות המובנות תמיד, ועוד כל מסעדה מ-siteRegistry.
// כותב list=[...] ל-GITHUB_OUTPUT. בכל תקלה — חוזר לרשימה הקבועה, כדי שההתראות של המסעדות המובנות לא ייעצרו
import fs from "node:fs";
const BASE = ["rosie", "jaco"];
let list = BASE.slice();
try {
  const { default: admin } = await import("firebase-admin");
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  const db = admin.firestore(), docs = (await db.collection("siteRegistry").get()).docs;
  for (const d of docs) if (/^[a-z][a-z0-9-]{1,19}$/.test(d.id) && !list.includes(d.id) && (d.data() || {}).active !== false && (d.data() || {}).archived !== true) list.push(d.id); // מסעדה שנמחקה: בלי שרת התראות
  /* 2.16.5: עותק של הרשימה ב-meta/srv (שורש, רק השרת קורא וכותב) — כל ריצה של notify.mjs קוראת מסמך אחד במקום את כל הרשימה.
     באותה כתיבה: הקריאות של המשימה הזו נוספות למונה היומי (r + התאריך בשעון האוקיינוס השקט, שם המכסה מתאפסת). תקלה בכתיבה לא עוצרת כלום: notify.mjs יקרא את הרשימה בעצמו */
  try {
    const cache = {}, str = (v, n) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : null);
    for (const d of docs.slice(0, 60)) {
      if (!/^[a-z][a-z0-9-]{1,19}$/.test(d.id)) continue;
      const x = d.data() || {}, c = {}, at = x.archivedAt;
      if (str(x.name, 40)) c.name = str(x.name, 40);
      if (x.noCut === true) c.noCut = true;
      if (Array.isArray(x.cats)) c.cats = x.cats.filter((v) => typeof v === "string").slice(0, 40);
      if (x.archived === true) { c.archived = true; if (at && typeof at.toMillis === "function") c.archivedAt = { seconds: Math.floor(at.toMillis() / 1000) }; else if (at && typeof at.seconds === "number") c.archivedAt = { seconds: at.seconds }; else if (typeof at === "number") c.archivedAt = at; }
      cache[d.id] = c;
    }
    const key = "r" + new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date()).replace(/-/g, "");
    await db.collection("meta").doc("srv").set({ sites: cache, sitesAt: Date.now(), [key]: admin.firestore.FieldValue.increment(Math.max(1, docs.length)) }, { mergeFields: ["sites", "sitesAt", key] });
  } catch (e) { console.error("sites cache write failed"); }
} catch (e) { console.error("registry read failed, using", BASE.join(",")); }
const out = "list=" + JSON.stringify(list.slice(0, 50));
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, out + "\n");
console.log(out);
process.exit(0);
