// גיבוי לילי: כל המסד (המסעדה הראשית, כל המסעדות, משתמשים והגדרות) לקובץ אחד מוצפן. רץ ב-GitHub Actions (backup.yml)
// המאגר החי ציבורי — לכן הקובץ תמיד מוצפן ב-BACKUP_KEY, ובלי המפתח אי אפשר לקרוא אותו
import fs from "node:fs";
import { exportAll, pack, needKey, countsOf, unpack, drill, usageKey, budgetCheck } from "./backup-lib.mjs";

const KEY = (() => { try { return needKey(process.env.BACKUP_KEY); } catch (e) { console.error("✗", e.message); process.exit(2); } })();
const OUT = process.argv[2] || "mizo-backup.enc";
const { default: admin } = await import("firebase-admin");
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
/* 2.16.5: תקציב הקריאות היומי (meta/srv, משותף עם שרת ההתראות). אם הגיבוי יעבור את התקרה (READS_HARD, 45,000) — לא מתחילים, ואומרים למה.
   הגיבוי עצמו לא השתנה: אותו ייצוא מלא ואותו תרגיל שחזור. בסוף הקריאות שלו נוספות למונה */
/* 2.17: הגיבוי הלילי קורא כל מסמך פעם אחת (לפי מבנה המסד). ב-1 לחודש (או BACKUP_DEEP=1) סריקה מלאה כמו קודם, שתופסת גם תת-אוסף לא צפוי */
let DEEP = process.env.BACKUP_DEEP === "1" || new Date().getUTCDate() === 1;
const fdb = admin.firestore(), SRV = fdb.collection("meta").doc("srv"), HARD = +process.env.READS_HARD > 0 ? +process.env.READS_HARD : 45000, stat = { reads: 2 };
async function addReads() { try { await SRV.set({ [usageKey()]: admin.firestore.FieldValue.increment(stat.reads) }, { merge: true }); } catch (e) { console.error("budget write failed:", String(e.message).slice(0, 80)); } }
let bc = { ok: true, used: 0, est: 0, hard: HARD };
/* 2.17: סריקה מלאה שנחסמה בתקציב (או נפלה) נשארת חייבת: meta/backup.deepDue, ומנסים שוב בלילה הבא. גיבוי מלא תקין מוחק את הדגל (המסמך נכתב מחדש) */
try { const last = (await fdb.collection("meta").doc("backup").get()).data(); if (last && last.deepDue === true) DEEP = true;
  if (DEEP && last) await fdb.collection("meta").doc("backup").set({ deepDue: true }, { merge: true });
  bc = budgetCheck((await SRV.get()).data(), last, HARD, Date.now(), DEEP); } catch (e) { console.error("budget check failed, continuing:", String(e.message).slice(0, 80)); }
if (!bc.ok) { console.error(`✗ הגיבוי לא התחיל: נעשו היום ${bc.used} קריאות, הגיבוי צפוי לעלות ${bc.est}, והתקרה היומית ${bc.hard}. ינסה שוב בלילה הבא (או הפעלה ידנית אחרי 10:00)`); stat.reads = 2; await addReads(); process.exit(3); }
let dump;
try { dump = await exportAll(fdb, stat, { deep: DEEP }); } catch (e) { await addReads(); throw e; } /* גם גיבוי שנפל באמצע נספר */
await addReads();
// חשבונות התחברות: רק מזהה, שם משתמש ומצב (בלי סיסמאות). הסיסמאות נשארות ב-Firebase
dump.auth = [];
let tok;
do { const r = await admin.auth().listUsers(1000, tok); r.users.forEach((u) => dump.auth.push({ uid: u.uid, email: u.email || null, disabled: !!u.disabled, created: u.metadata && u.metadata.creationTime || null })); tok = r.pageToken; } while (tok);
const buf = pack(dump, KEY);
fs.writeFileSync(OUT, buf);
// בדיקה מיידית: הקובץ נפתח עם המפתח, ותרגיל שחזור בזיכרון מחזיר בדיוק את אותם מסמכים
const back = unpack(fs.readFileSync(OUT), KEY), d = await drill(back);
console.log("backup", DEEP ? "deep" : "fast", dump.n, "docs,", dump.auth.length, "accounts,", Math.round(buf.length / 1024), "KB,", stat.reads, "reads");
console.log(JSON.stringify(countsOf(dump.docs)));
// סימון לשרת ההתראות (meta/backup): at = הגיבוי התקין האחרון. גיבוי שנכשל לא מזיז את at — אחרי 36 שעות בלי גיבוי תקין גדי מקבל התראה אחת
const mref = fdb.collection("meta").doc("backup");
if (!d.ok) { console.error("✗ תרגיל שחזור נכשל", JSON.stringify(d)); await mref.set({ ok: false, failAt: Date.now() }, { merge: true }).catch(() => {}); process.exit(1); }
/* 2.17: עותק שני — ל-Cloud Storage של אותו פרויקט (אותו מפתח שירות, בלי סוד חדש). BACKUP_BUCKET (משתנה, לא סוד) ריק = בלי עותק שני.
   אחרי ההעלאה מורידים בחזרה ובודקים: אותם בייטים (sha256), נפתח עם המפתח, ותרגיל שחזור. עותק שנכשל = הריצה אדומה (קוד 4), הגיבוי הראשי נשאר תקין */
let copy2 = null, copy2Err = "";
if (process.env.BACKUP_BUCKET) {
  try {
    const { createHash } = await import("node:crypto"), h = (b) => createHash("sha256").update(b).digest("hex");
    const f = admin.storage().bucket(process.env.BACKUP_BUCKET).file("backups/" + OUT.split("/").pop());
    await f.save(buf, { resumable: false, contentType: "application/octet-stream" });
    const [got] = await f.download(), d2 = await drill(unpack(got, KEY));
    copy2 = h(got) === h(buf) && d2.ok; if (!copy2) copy2Err = "mismatch"; console.log(copy2 ? "COPY2 OK" : "✗ COPY2 MISMATCH", "backups/" + OUT.split("/").pop());
  } catch (e) { copy2 = false; copy2Err = String((e && (e.code || e.message)) || e).slice(0, 80); console.error("✗ עותק שני נכשל:", String(e.message).slice(0, 120)); }
  if (!copy2) process.exitCode = 4;
}
await mref.set({ at: Date.now(), n: dump.n, kb: Math.round(buf.length / 1024), ok: true, reads: stat.reads, ...(copy2 == null ? {} : copy2 ? { copy2 } : { copy2, copy2Err }) }).catch((e) => console.error("meta/backup לא נכתב:", String(e.message).slice(0, 80))); /* הקובץ כבר נשמר: לא מכשילים את הגיבוי */
console.log("DRILL OK", d.n);
