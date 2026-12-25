# SmartCal Proxy Worker

جایگزین اختصاصی پروکسی‌های عمومی برای قیمت‌ها (tgju و صرافی‌ها) و خبرها.
فقط هاست‌های داخل فهرست مجاز و فقط با HTTPS کار می‌کند.

## دیپلوی (یک بار، حدود دو دقیقه)

1. وارد داشبورد Cloudflare شو: Workers & Pages ← Create ← Create Worker
2. اسمش را بگذار `smartcal-proxy` و Deploy کن
3. Edit code را بزن، محتوای `smartcal-proxy.js` را جایگزین کن و دوباره Deploy کن
4. آدرس ورکر (مثل `https://smartcal-proxy.<your-subdomain>.workers.dev`) را به Muse بده
   تا در `SMARTCAL_PROXY_BASE` در app.js ثبت شود و پروکسی‌های عمومی حذف شوند

## تست سریع

`https://smartcal-proxy.<your-subdomain>.workers.dev/?url=https%3A%2F%2Fcall5.tgju.org%2Fajax.json`
باید JSON قیمت‌ها را برگرداند. هر هاست دیگری پاسخ 403 می‌گیرد.
