# اتصال GitHub به Cloudflare و Deploy خودکار Technamooz AI v2.0.0

این پروژه اکنون دو workflow دارد:

- `.github/workflows/deploy.yml`: بعد از هر `push` به branch `main` و همچنین اجرای دستی، تست‌ها را اجرا می‌کند و سپس Worker را deploy می‌کند.
- `.github/workflows/migrate.yml`: فقط به‌صورت دستی و با وارد کردن عبارت `APPLY`، migration remote D1 را اجرا می‌کند.

امنیت عمداً به این شکل طراحی شده است: push عادی هرگز migration remote یا secret rotation انجام نمی‌دهد.

## معماری deploy

```text
GitHub push به main
        |
        v
npm ci -> npm run check -> npm test
        |
        v
ساخت wrangler.deploy.json از GitHub Variables
        |
        v
npx wrangler deploy --config wrangler.deploy.json
        |
        v
Cloudflare Workers + Assets
```

فایل `wrangler.deploy.json` در repository commit نمی‌شود و در هر اجرای workflow از `wrangler.json` و GitHub Variables ساخته می‌شود.

## مرحلهٔ اول: ساخت repository در GitHub

اگر هنوز repository ندارید:

1. در GitHub یک repository جدید بسازید.
2. برای پروژهٔ production، repository را `Private` انتخاب کنید.
3. فایل‌های پروژه را push کنید.
4. branch اصلی را `main` نام‌گذاری کنید.

از داخل root پروژه:

```bash
git init
git add .
git commit -m "release: Technamooz AI v2.0.0"
git branch -M main
git remote add origin https://github.com/YOUR_USER/YOUR_REPO.git
git push -u origin main
```

قبل از `git add .` مطمئن شوید `.dev.vars`، `.env`، `node_modules` و credential واقعی در repository نیستند.

## مرحلهٔ دوم: ساخت Cloudflare resources

این کار را یک‌بار روی سیستم administrator انجام دهید:

```bash
npx wrangler login
npx wrangler kv namespace create KV
npx wrangler d1 create technamooz_ai
```

از خروجی این دو مقدار را نگه دارید:

```text
KV namespace ID
D1 database ID
```

در Cloudflare account، مقدار Account ID را نیز پیدا کنید.

مقدارهای resource ID محرمانهٔ مطلق نیستند، اما باید repository و deployment صحیح را هدف بگیرند. آن‌ها در GitHub Variables ذخیره می‌شوند تا داخل source config hardcode نشوند.

## مرحلهٔ سوم: ساخت Cloudflare API Token

در Cloudflare برای GitHub Actions یک API Token جداگانه بسازید؛ از Global API Key استفاده نکنید.

Token باید فقط به account مورد نظر محدود باشد و permissionهای لازم برای deployment را داشته باشد. برای workflow فعلی حداقل permission مربوط به deploy Worker لازم است. اگر migration workflow را فعال می‌کنید، permission مربوط به D1 نیز لازم است. از دادن دسترسی گستردهٔ غیرضروری خودداری کنید.

این token فقط یک‌بار در GitHub Secret ذخیره می‌شود و هرگز در `wrangler.json` یا log قرار نمی‌گیرد.

## مرحلهٔ چهارم: ساخت GitHub Environment

در repository بروید به:

```text
Settings -> Environments -> New environment
```

نام environment را دقیقاً این مقدار قرار دهید:

```text
production
```

می‌توانید برای این environment، required reviewer اضافه کنید تا هر deploy production بعد از تأیید انسانی انجام شود.

## مرحلهٔ پنجم: ثبت GitHub Secrets

در مسیر زیر:

```text
Settings -> Secrets and variables -> Actions -> Secrets -> New repository secret
```

یا در سطح environment `production`، این دو secret را بسازید:

```text
CLOUDFLARE_API_TOKEN
CLOUDFLARE_ACCOUNT_ID
```

مقدار `CLOUDFLARE_API_TOKEN` همان API Token ساخته‌شده در Cloudflare است. مقدار `CLOUDFLARE_ACCOUNT_ID` شناسهٔ account Cloudflare است.

این secretها با این secretهای runtime پروژه متفاوت‌اند:

```text
ENCRYPTION_KEY
ADMIN_PASSWORD
TELEGRAM_BOT_TOKEN
TELEGRAM_WEBHOOK_SECRET
OPENROUTER_API_KEY
```

Runtime secretها باید جداگانه در Cloudflare Worker با `wrangler secret put` تنظیم شوند؛ GitHub Actions آن‌ها را deploy نمی‌کند و نباید برای deploy به workflow اضافه شوند.

## مرحلهٔ ششم: ثبت GitHub Variables

در همان بخش:

```text
Settings -> Secrets and variables -> Actions -> Variables
```

در environment `production` این دو variable را بسازید:

```text
CLOUDFLARE_KV_NAMESPACE_ID
CLOUDFLARE_D1_DATABASE_ID
```

مقدارها همان IDهایی هستند که از commandهای `wrangler kv namespace create` و `wrangler d1 create` دریافت کردید.

## مرحلهٔ هفتم: migration اولیه و runtime secretها

قبل از اولین deploy یا بلافاصله پس از آن، runtime secretها را یک‌بار برای Worker تنظیم کنید:

```bash
npx wrangler secret put ENCRYPTION_KEY
npx wrangler secret put ADMIN_PASSWORD
```

در صورت استفاده:

```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_WEBHOOK_SECRET
npx wrangler secret put OPENROUTER_API_KEY
npx wrangler secret put GROQ_API_KEY
npx wrangler secret put GEMINI_API_KEY
```

سپس migration remote را از طریق GitHub اجرا کنید:

1. به تب `Actions` بروید.
2. workflow با نام `Apply D1 Migrations` را انتخاب کنید.
3. روی `Run workflow` بزنید.
4. در input مربوط به confirmation دقیقاً بنویسید:

```text
APPLY
```

5. workflow را اجرا کنید.

اگر عبارت دقیق `APPLY` وارد نشود، job اجرا نمی‌شود.

## مرحلهٔ هشتم: اولین deploy خودکار

بعد از push به `main`:

1. به تب `Actions` بروید.
2. workflow `Deploy Technamooz AI` را باز کنید.
3. مراحل `npm ci`، `npm run check` و `npm test` را بررسی کنید.
4. در صورت موفقیت، مرحلهٔ `Deploy Worker` اجرا می‌شود.

از این به بعد هر push به `main` یک deploy جدید ایجاد می‌کند.

برای deploy دستی:

1. `Actions` را باز کنید.
2. `Deploy Technamooz AI` را انتخاب کنید.
3. `Run workflow` را بزنید.
4. branch مورد نظر را انتخاب کنید.

## ترتیب امن پیشنهادی برای اولین راه‌اندازی

```text
1. ساخت KV و D1
2. ساخت Cloudflare API Token
3. تنظیم GitHub Environment به نام production
4. تنظیم GitHub Secrets و Variables
5. تنظیم ENCRYPTION_KEY و ADMIN_PASSWORD در Cloudflare
6. اجرای workflow دستی Apply D1 Migrations با APPLY
7. push به main
8. بررسی workflow Deploy Technamooz AI
9. تست /health، /admin و Web Chat
10. تنظیم Telegram و providerهای دیگر
```

## فعال‌سازی review قبل از production

برای جلوگیری از deploy ناخواسته:

1. در environment `production` گزینهٔ required reviewers را فعال کنید.
2. branch protection برای `main` فعال کنید.
3. حداقل یک pull request review و status check موفق را اجباری کنید.
4. direct push به `main` را برای افراد غیرمجاز ببندید.

در این حالت، GitHub همچنان deploy را خودکار انجام می‌دهد، اما بعد از کنترل کیفیت و approval انسانی.

## تفاوت deploy و migration

`deploy.yml` فقط code و static assets را deploy می‌کند و migration remote اجرا نمی‌کند. این رفتار عمدی است؛ چون migration ممکن است schema یا دادهٔ production را تغییر دهد.

`migrate.yml` فقط با اجرای دستی و confirmation `APPLY` اجرا می‌شود. قبل از اجرای آن از D1 backup بگیرید و migration را ابتدا روی local یا staging بررسی کنید.

## خطاهای رایج

### `CLOUDFLARE_KV_NAMESPACE_ID is missing`

Variable با همین نام در environment `production` ساخته نشده یا workflow به environment صحیح متصل نیست.

### `CLOUDFLARE_D1_DATABASE_ID is missing`

ID واقعی D1 در GitHub Variables ثبت نشده است.

### `Authentication error`

API Token، Account ID یا permissionهای token را بررسی کنید. Global API Key استفاده نکنید.

### تست‌ها pass می‌شوند اما deploy fail می‌شود

موارد زیر را بررسی کنید:

- Account ID صحیح است.
- API Token به account صحیح محدود شده است.
- KV و D1 متعلق به همان account هستند.
- `wrangler.deploy.json` در workflow ساخته شده است.
- IDهای GitHub Variables placeholder نیستند.

### chat بالا می‌آید اما provider پاسخ نمی‌دهد

این موضوع معمولاً به GitHub Actions مربوط نیست. runtime secretهای provider را با `wrangler secret list` بررسی کنید و provider را از پنل admin تست کنید؛ مقدار secret را چاپ نکنید.

## rollback

برای rollback کد، یک commit سالم قبلی را به‌صورت pull request برگردانید یا deployment قبلی Worker را از Cloudflare انتخاب کنید. `ENCRYPTION_KEY` را حذف یا rotate نکنید، چون credentialهای encrypted به آن وابسته‌اند.

برای rollback schema، migration destructive اجرا نکنید. migrationهای D1 را forward و additive طراحی کنید.

## وضعیت فعلی

Workflowها و generator در working copy اضافه شده‌اند، اما repository GitHub واقعی، Cloudflare account، API Token و environment شما در این session متصل نشده‌اند. بنابراین push واقعی به GitHub و deploy production انجام نشده است.
