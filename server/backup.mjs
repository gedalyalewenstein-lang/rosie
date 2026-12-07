// גיבוי לילי: כל המסד (rosie, כל המסעדות, משתמשים והגדרות) לקובץ אחד מוצפן. רץ ב-GitHub Actions (backup.yml)
// המאגר החי ציבורי — לכן הקובץ תמיד מוצפן ב-BACKUP_KEY, ובלי המפתח אי אפשר לקרוא אותו
import fs from "node:fs";
import { exportAll, pack, needKey, countsOf, unpack, drill, usageKey, budgetCheck } from "./backup-lib.mjs";

const KEY = (() => { try { return needKey(process.env.BACKUP_KEY); } catch (e) { console.error("✗", e.message); process.exit(2); } })();
const OUT = process.argv[2] || "mizo-backup.enc";
const { default: admin } = await import("firebase-admin");
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
/* 2.16.5: תקציב הקריאות היומי (meta/srv, משותף עם שרת ההתראות). אם הגיבוי יעבור את התקרה (READS_HARD, 45,000) — לא מתחילים, ואומרים למה.
   הגיבוי עצמו לא השתנה: אותו ייצוא מלא ואותו תרגיל שחזור. בסוף הקריאות שלו נוספות למונה */
const fdb = admin.firestore(), SRV = fdb.collection("meta").doc("srv"), HARD = +process.env.READS_HARD > 0 ? +process.env.READS_HARD : 45000, stat = { reads: 2 };
async function addReads() { try { await SRV.set({ [usageKey()]: admin.firestore.FieldValue.increment(stat.reads) }, { merge: true }); } catch (e) { console.error("budget write failed:", String(e.message).slice(0, 80)); } }
let bc = { ok: true, used: 0, est: 0, hard: HARD };
try { bc = budgetCheck((await SRV.get()).data(), (await fdb.collection("meta").doc("backup").get()).data(), HARD); } catch (e) { console.error("budget check failed, continuing:", String(e.message).slice(0, 80)); }
if (!bc.ok) { console.error(`✗ הגיבוי לא התחיל: נעשו היום ${bc.used} קריאות, הגיבוי צפוי לעלות ${bc.est}, והתקרה היומית ${bc.hard}. ינסה שוב בלילה הבא (או הפעלה ידנית אחרי 10:00)`); stat.reads = 2; await addReads(); process.exit(3); }
let dump;
try { dump = await exportAll(fdb, stat); } catch (e) { await addReads(); throw e; } /* גם גיבוי שנפל באמצע נספר */
await addReads();
// חשבונות התחברות: רק מזהה, שם משתמש ומצב (בלי סיסמאות). הסיסמאות נשארות ב-Firebase
dump.auth = [];
let tok;
do { const r = await admin.auth().listUsers(1000, tok); r.users.forEach((u) => dump.auth.push({ uid: u.uid, email: u.email || null, disabled: !!u.disabled, created: u.metadata && u.metadata.creationTime || null })); tok = r.pageToken; } while (tok);
const buf = pack(dump, KEY);
fs.writeFileSync(OUT, buf);
// בדיקה מיידית: הקובץ נפתח עם המפתח, ותרגיל שחזור בזיכרון מחזיר בדיוק את אותם מסמכים
const back = unpack(fs.readFileSync(OUT), KEY), d = await drill(back);
console.log("backup", dump.n, "docs,", dump.auth.length, "accounts,", Math.round(buf.length / 1024), "KB,", stat.reads, "reads");
console.log(JSON.stringify(countsOf(dump.docs)));
// סימון לשרת ההתראות (meta/backup): at = הגיבוי התקין האחרון. גיבוי שנכשל לא מזיז את at — אחרי 36 שעות בלי גיבוי תקין גדי מקבל התראה אחת
const mref = fdb.collection("meta").doc("backup");
if (!d.ok) { console.error("✗ תרגיל שחזור נכשל", JSON.stringify(d)); await mref.set({ ok: false, failAt: Date.now() }, { merge: true }).catch(() => {}); process.exit(1); }
await mref.set({ at: Date.now(), n: dump.n, kb: Math.round(buf.length / 1024), ok: true, reads: stat.reads }).catch((e) => console.error("meta/backup לא נכתב:", String(e.message).slice(0, 80))); /* הקובץ כבר נשמר: לא מכשילים את הגיבוי */
console.log("DRILL OK", d.n);
