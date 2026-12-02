/* דפי המוצר: אותו מראה שנבחר באפליקציה (rosie-theme: light / auto / dark, ברירת מחדל כהה). לא שומר כלום ולא שולח כלום */
try { var t = localStorage.getItem("rosie-theme"); if (t === "light" || (t === "auto" && matchMedia("(prefers-color-scheme: light)").matches)) document.documentElement.dataset.theme = "light"; } catch (e) {}
