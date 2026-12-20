# שרת מיזו

המאגר הזה הוא השרת של מיזו. האתר עצמו לא כאן: הוא ב-Cloudflare (mizoik.co.il), והקוד שלו ב-`rosie-dev`.

- `server/notify.mjs` – רץ כל 5 דקות (`.github/workflows/notify.yml`): התראות, מיז (קבלות, מתכונים, שאלות, אלרגנים), סגירת יום.
- `server/backup.mjs` – גיבוי לילי (`backup.yml`). `restore.yml` – שחזור מגיבוי.
- המפתחות (Firebase, Claude, גיבוי) שמורים ב-Secrets של המאגר הזה. **לא למחוק את המאגר.**
- עדכון: בונים ב-`rosie-dev` (`python3 app/build.py --project mizo`) ומעתיקים את `app/server-mizo/notify.mjs` ל-`server/notify.mjs`. בכל commit כותבים את ה-commit הקודם לחזרה.
