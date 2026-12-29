# فرا تایم (فرا تایم | Fara Time) — بسته تبدیل به APK در گیت‌هاب

این پروژه با **Capacitor 6** و **GitHub Actions** آماده شده است تا فایل وب اپلیکیشن **فرا تایم** را بدون نیاز به نصب Android Studio روی کامپیوتر، مستقیماً در گیت‌هاب به فایل نصبی اندروید (`FaraTime.apk`) تبدیل کنید.

## مشخصات بسته
- **شناسه بسته (Package ID):** `com.faratime.app`
- **نام نمایشی در اندروید:** فرا تایم
- **نسخه:** `1.0.0` (Version Code: `1`)
- **پلاگین‌های Capacitor:** `clipboard`, `filesystem`, `share`, `local-notifications`, `splash-screen`, `status-bar`
- **شروع بدون داده نمونه:** `بله (نسخه خام)`

## روش ۱: آپلود با Git (پیشنهادی — مطمئن‌ترین روش)
فایل زیپ را در یک پوشه Extract کنید، داخل همان پوشه ترمینال باز کنید و این دستورات را اجرا کنید:

```bash
git init
git add .
git commit -m "Initial Fara Time APK setup"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

## روش ۲: آپلود از طریق وب‌سایت گیت‌هاب (نکته مهم پوشه مخفی `.github`)
وقتی فایل‌ها را با Drag & Drop روی سایت گیت‌هاب می‌کشید، ممکن است سیستم‌عامل پوشه مخفی `.github` را نادیده بگیرد!
اگر این اتفاق افتاد:
1. بقیه فایل‌ها و پوشه‌ها (`www`, `scripts`, `assets`, `package.json`, `capacitor.config.json`, `build-meta.json`) را آپلود کنید.
2. در مخزن گیت‌هاب به تب **Add file → Create new file** بروید.
3. نام فایل را دقیقاً این بگذارید: `.github/workflows/build-apk.yml`
4. محتوای فایل `build-apk.yml` را داخل آن Paste و Commit کنید.

## دریافت فایل APK آماده نصب
1. در مخزن گیت‌هاب وارد تب **Actions** شوید.
2. روی **Build Android APK** کلیک کنید (اگر اجرا نشده، دکمه **Run workflow** را بزنید).
3. حدود ۲ تا ۳ دقیقه صبر کنید تا تیک سبز نمایش داده شود.
4. وارد همان اجرا شوید و از بخش **Artifacts** فایل **FaraTime-APK** را دانلود و Extract کنید تا `FaraTime.apk` را روی گوشی اندروید نصب کنید.
