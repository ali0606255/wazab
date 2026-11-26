# نموذج المنيو الرقمي — Menu Template

هذا الملف مستخرج من موقع **وزّاب** الشغّال، ويصف كل شي تحتاجه لبناء منيو رقمي بنفس الجودة لأي عميل جديد: الهيكل، الألوان والخطوط، كل مكوّن بتفاصيله، السلوك، المحتوى، والـ SEO.

**القاعدة الذهبية:** الكود (`components/`, `lib/`, `app/`) ما يتغيّر من عميل لعميل. اللي يتغيّر فقط: **التوكنز** (الألوان والخطوط)، **الشعار**، **ملفات `content/`**، و**الأعلام** في `lib/config.ts`.

> المرجع الحي للقيم هو الكود نفسه (`app/globals.css`، `components/*`). لو اختلف هذا الملف مع الكود، الكود هو الصح — حدّث الملف.

---

## ١. خطوات إنشاء منيو لعميل جديد

1. انسخ المستودع كاملاً (`git clone` ثم احذف `.git` وابدأ مستودعاً جديداً).
2. غيّر التوكنز في `app/globals.css` (القسم ٣) — ألوان العميل فقط.
3. بدّل ملفات الشعار في `public/brand/` (القسم ٩) وأيقونة `app/icon.svg`.
4. بدّل الخطوط في `lib/fonts.ts` وملفات `app/fonts/` و`app/og/` (القسم ٣-٣).
5. حدّث `content/site.ts`: الاسم، الشعار النصي، القصة، العنوان، الساعات، الجوال، الإنستغرام، النطاق.
6. اكتب المنيو في `content/menu.ar.ts` و`content/menu.en.ts` (القسم ٧).
7. اضبط الأعلام في `lib/config.ts`: الأسعار، السعرات، البحث.
8. حدّث قاموس الواجهة `lib/i18n.ts` إن تغيّرت العملة أو النصوص (`currency`, `caloriesUnit`, `placeholderNotice`).
9. أضف الفروع إن وُجدت (القسم ٧-٣).
10. استبدل قسم الاعتماد (`SpotCredit`) باعتماد جهتك أو احذفه (القسم ٦-١٢).
11. ابنِ: `npm ci && npm run build`، ثم انشر على Vercel (`DEPLOY.md`).
12. بعد ربط النطاق النهائي غيّر `site.url` وأعد النشر (يصلح الـ canonical والـ sitemap).

---

## ٢. المعمارية

| الطبقة    | القرار                                                           |
| --------- | ---------------------------------------------------------------- |
| الإطار    | Next.js 16 (App Router) + React 19 + TypeScript strict           |
| التنسيق   | Tailwind CSS v4، التوكنز في `@theme` داخل `app/globals.css`      |
| العرض     | **ثابت بالكامل (SSG)**: لا قاعدة بيانات ولا طلبات وقت التشغيل    |
| اللغات    | عربي (افتراضي، RTL) وإنجليزي (LTR) عبر مقطع `[locale]` في الرابط |
| الاستضافة | Vercel — أي push على `main` = نشر إنتاجي                         |

```
app/
  [locale]/layout.tsx        <html lang dir>، الخطوط، Header/Footer، metadata لكل لغة
  [locale]/page.tsx          الصفحة الرئيسية: hero + شريط الأقسام + المنيو كله
  [locale]/[category]/page.tsx   صفحة قسم واحد (رابط عميق لـ QR أو منشور)
  [locale]/opengraph-image.tsx   صورة المشاركة لكل لغة
  [locale]/not-found.tsx
  branch-2/[locale]/...      نسخة فرع ثانٍ بنفس الواجهة (القسم ٧-٣)
  globals.css                مصدر الحقيقة للتصميم
content/                     ← الشي الوحيد اللي يحرره العميل
  menu.ar.ts  menu.en.ts  site.ts
lib/
  types.ts  menu.ts  i18n.ts  config.ts  fonts.ts  schema.ts  branches.ts
components/                  مكوّنات عرض فقط (القسم ٦)
public/brand/  public/menu/  الشعار وصور الأصناف
```

**طبقة البيانات:** لا مكوّن يقرأ `content/` مباشرة. كلها تمر عبر `lib/menu.ts` (دوال async: `getMenu`, `getCategory`, `getCategoryIds`, `getAllItems`). هذا هو «المفصل» اللي تبدّل خلفه المصدر لاحقاً (CMS، قاعدة بيانات، نظام نقاط البيع) بدون لمس أي مكوّن.

---

## ٣. التوكنز (Design Tokens)

### ٣-١ الألوان

أربعة ألوان فقط. كل شي ثانوي (نص خافت، خطوط رفيعة، hover) هو **شفافية** من هذي الألوان، ما يُضاف لون خامس.

| التوكن              | قيمة وزّاب | الدور                                        |
| ------------------- | ---------- | -------------------------------------------- |
| `--color-canvas`    | `#ffffff`  | الورقة البيضاء، المساحات السلبية             |
| `--color-cream`     | `#f8e9d1`  | خلفية الصفحة                                 |
| `--color-ink`       | `#1c1c1c`  | النص والهيكل والفوتر                         |
| `--color-botanical` | `#426337`  | لون التمييز فقط، **حد أقصى ١٠–١٥٪ من السطح** |

نسبة التوزيع **٦٠ / ٣٠ / ١٠**: كريم/أبيض ٦٠، حبر ٣٠، تمييز ١٠.

درجات الشفافية المستخدمة فعلياً:

| الاستخدام               | الدرجة                                                     |
| ----------------------- | ---------------------------------------------------------- |
| نص ثانوي                | `ink/70` · وصف: `ink/65` · خافت: `ink/55` · أخفت: `ink/45` |
| إطارات الأزرار والشارات | `ink/15` · أقوى: `ink/20` · hover: `ink/40–50`             |
| الخطوط الفاصلة          | `ink/10` (فواصل الأصناف وحدود البطاقات)                    |
| ترويسة ثابتة            | `canvas/90` + `backdrop-blur-md`                           |
| شريط الأقسام            | `canvas/95` + `backdrop-blur-sm`                           |
| خلفية الحقول والشارات   | `cream/40` للبحث · `cream/70` للشارة                       |

### ٣-٢ سلّم الخطوط

| الاسم          | الحجم          | Line-height | وزن | تباعد              |
| -------------- | -------------- | ----------- | --- | ------------------ |
| `text-h1`      | 3rem (48)      | 1.1         | 700 | -0.01em            |
| `text-h2`      | 2.25rem (36)   | 1.2         | 600 | —                  |
| `text-h3`      | 1.5rem (24)    | 1.3         | 500 | —                  |
| `text-h4`      | 1.125rem (18)  | 1.4         | 700 | 0.01em             |
| `text-eyebrow` | 0.8125rem (13) | 1.5         | 700 | 0.05em، حروف كبيرة |
| `text-body`    | 1rem (16)      | 1.6         | —   | —                  |
| `text-caption` | 0.875rem (14)  | 1.5         | —   | —                  |

نصوص صغيرة خاصة (شارات، سعرات، kicker): `0.6875rem` (11px) و`0.625rem` (10px) مكتوبة مباشرة في الكلاسات.
الحركة: `--ease-brand: cubic-bezier(0.22, 1, 0.36, 1)`.

### ٣-٣ الخطوط (Typefaces)

| الدور          | الخط                                 | ملاحظة                               |
| -------------- | ------------------------------------ | ------------------------------------ |
| عناوين لاتينية | Playfair Display 600/700             | لاتيني فقط                           |
| واجهة لاتينية  | Helvetica Neue → Arial (نظام)        | مرخّص، ما يُحزَّم، يُستدعى من الجهاز |
| العربي كله     | IBM Plex Sans Arabic 400/500/600/700 | عناوين ونصوص                         |

- الخطوط مستضافة ذاتياً عبر `next/font/local` (`lib/fonts.ts`): `font-display: swap`، preload، ومقاييس fallback لمنع قفزة التخطيط.
- العربي: `line-height: 1.8` (أعلى من اللاتيني لأن الخط يحتاج ارتفاعاً)، وعناوينه بوزن 600 وبدون letter-spacing.
- لتغيير الهوية: بدّل ملفات `app/fonts/*.woff2` و`lib/fonts.ts` وتوكنز `--font-*`. وانسخ نسخ `.woff` الثلاثة في `app/og/` لصورة المشاركة (لأن محرك الصورة ما يقرأ `woff2`).

### ٣-٤ كتلة التوكنز الجاهزة للنسخ

```css
@theme {
  --color-canvas: #ffffff;
  --color-cream: #f8e9d1;
  --color-ink: #1c1c1c;
  --color-botanical: #426337;

  --font-display: var(--font-playfair), Georgia, "Times New Roman", serif;
  --font-sans: "Helvetica Neue", Helvetica, Arial, sans-serif;
  --font-arabic: var(--font-plex-arabic), "Segoe UI", sans-serif;

  --text-h1: 3rem;
  --text-h1--line-height: 1.1;
  --text-h1--letter-spacing: -0.01em;
  --text-h1--font-weight: 700;
  --text-h2: 2.25rem;
  --text-h2--line-height: 1.2;
  --text-h2--font-weight: 600;
  --text-h3: 1.5rem;
  --text-h3--line-height: 1.3;
  --text-h3--font-weight: 500;
  --text-h4: 1.125rem;
  --text-h4--line-height: 1.4;
  --text-h4--letter-spacing: 0.01em;
  --text-h4--font-weight: 700;
  --text-eyebrow: 0.8125rem;
  --text-eyebrow--line-height: 1.5;
  --text-eyebrow--letter-spacing: 0.05em;
  --text-eyebrow--font-weight: 700;
  --text-body: 1rem;
  --text-body--line-height: 1.6;
  --text-caption: 0.875rem;
  --text-caption--line-height: 1.5;

  --ease-brand: cubic-bezier(0.22, 1, 0.36, 1);
}
```

### ٣-٥ مكافئ SCSS (لمن يبي Sass بدل Tailwind)

الواجهة الفعلية مبنية بـ Tailwind، لكن هذي ترجمة مباشرة للتوكنز والأجزاء المخصصة، تصلح أساساً لأي مشروع Sass:

```scss
// _tokens.scss
$canvas: #ffffff;
$cream: #f8e9d1;
$ink: #1c1c1c;
$botanical: #426337;

$font-display: var(--font-playfair), Georgia, "Times New Roman", serif;
$font-sans: "Helvetica Neue", Helvetica, Arial, sans-serif;
$font-arabic: var(--font-plex-arabic), "Segoe UI", sans-serif;

$content-width: 48rem; // max-w-3xl
$gutter: 1rem; // px-4
$header-sticky-top: 3.75rem; // ارتفاع الترويسة، يُستخدم لإلصاق شريط الأقسام تحتها
$touch-min: 2.75rem; // 44px، أقل هدف لمس

$radius-chip: 9999px;
$radius-card: 1rem; // rounded-2xl
$radius-thumb: 0.75rem; // rounded-xl

$ease-brand: cubic-bezier(0.22, 1, 0.36, 1);

@function ink($alpha) {
  @return rgba($ink, $alpha);
}

// _mixins.scss
@mixin chip($active: false) {
  display: inline-flex;
  align-items: center;
  min-height: $touch-min;
  padding-inline: 1rem;
  border-radius: $radius-chip;
  white-space: nowrap;
  font-size: 0.875rem;
  line-height: 1.5;
  transition:
    color 0.2s,
    background-color 0.2s,
    border-color 0.2s;
  @if $active {
    background: $ink;
    color: $canvas;
  } @else {
    border: 1px solid ink(0.15);
    color: ink(0.7);
    &:hover {
      border-color: ink(0.4);
      color: $ink;
    }
  }
}

@mixin paper {
  background: $canvas;
  border: 1px solid ink(0.1);
  border-radius: $radius-card;
  padding: 1.25rem;
  box-shadow:
    0 1px 2px rgba($ink, 0.05),
    0 12px 32px -14px rgba($ink, 0.18);
  @media (min-width: 640px) {
    padding: 2rem;
  }
}

@mixin no-scrollbar {
  scrollbar-width: none;
  -ms-overflow-style: none;
  &::-webkit-scrollbar {
    display: none;
  }
}

// _base.scss
html {
  scroll-behavior: smooth;
  scroll-padding-top: 8.5rem;
  -webkit-text-size-adjust: 100%;
}
body {
  background: $cream;
  color: $ink;
  font-family: $font-sans;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
body::before {
  content: "";
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: $cream url("/brand/leaf-pattern.svg") repeat;
  background-size: 140px 140px;
}
:lang(ar) {
  font-family: $font-arabic;
  line-height: 1.8;
}
:focus-visible {
  outline: 2px solid $botanical;
  outline-offset: 3px;
  border-radius: 2px;
}

// خط «الاسم … السعر» الكلاسيكي. flex وليس border على الاسم، فينعكس تلقائياً في RTL.
.menu-leader {
  flex: 1 1 auto;
  align-self: end;
  margin-bottom: 0.4em;
  min-width: 1.25rem;
  border-bottom: 1px dotted currentColor;
  opacity: 0.28;
}

@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## ٤. تشريح الصفحة

```
┌──────────────────────────────────────────┐
│ [تخطَّ إلى القائمة]  ← مخفي، يظهر بالتركيز │
├──────────────────────────────────────────┤
│ HEADER   sticky top-0 z-20               │  شعار+وسم ‹——›  زر اللغة
├──────────────────────────────────────────┤
│ HERO     py-16 / sm:py-24  وسط           │  الشعار الكامل 132px
│          eyebrow (tagline) · H1 · القصة  │  بلا خلفية، النمط يظهر خلفه
├──────────────────────────────────────────┤
│ CATEGORY RAIL  sticky top-[3.75rem] z-10 │  chips تُمرَّر أفقياً
├──────────────────────────────────────────┤
│ ┌── الورقة البيضاء (paper) ────────────┐ │
│ │ بحث · فلاتر الشارات · عدد النتائج    │ │
│ │ ── قسم ──────────────────────────── │ │
│ │ صورة │ الاسم ········ السعر          │ │
│ │      │ الوصف · السعرات · شارات       │ │
│ │ ── قسم ...                           │ │
│ │ ملاحظة سفلية (حد علوي)               │ │
│ └──────────────────────────────────────┘ │
├──────────────────────────────────────────┤
│ FOOTER  bg-ink، mt-20، py-14             │
└──────────────────────────────────────────┘
```

**الأبعاد الثابتة**

| العنصر              | القيمة                                                              |
| ------------------- | ------------------------------------------------------------------- |
| عرض المحتوى         | `max-w-3xl` (48rem = 768px) في الترويسة والـ hero والمنيو والفوتر   |
| الهوامش الجانبية    | `px-4` (16px)                                                       |
| إزاحة التمرير       | `scroll-padding-top: 8.5rem` على `html`، و`scroll-mt-32` على كل قسم |
| الورقة              | `p-5` (موبايل) / `sm:p-8`، `rounded-2xl`، حد `ink/10`، ظل مزدوج     |
| المسافة بين الأقسام | `space-y-16`                                                        |
| أقل هدف لمس         | `min-h-11` (44px) لكل زر ورابط                                      |

**الخلفية:** الصفحة كريم، وفوقها نمط غصون (`public/brand/leaf-pattern.svg`) كطبقة `body::before` ثابتة (`position: fixed; z-index: -1`) عشان التمرير يبقى سلساً. الملف غصون بلون `#426337` وشفافية `0.4` على خلفية شفافة، يُعرض ببلاط **140×140** (الملف 92×148 ويتناسب داخله بدون تشوّه). لون الخلفية الكريم يأتي من `body` و`body::before`، مو من الملف. النمط لازم يُحَس ولا ينافس النص، فعند تغيير ألوان العميل اضبط لون الغصون وشفافيتها. أي نص طويل يُوضع على الورقة البيضاء، ما يُكتب مباشرة فوق النمط.

---

## ٥. أهداف الجودة (تنطبق على كل منيو)

- **RTL أولاً:** استخدم الخصائص المنطقية فقط (`ps/pe`, `ms/me`, `start/end`, `border-s`) وما تكتب `left/right`. شريط الأقسام يأخذ `dir` صريحاً من اللغة.
- **الجوال أولاً:** يشتغل على ٣٦٠px (يظهر ٣ chips فقط في الشريط)، بدون تمرير أفقي للصفحة.
- **الوصولية:** كل صورة زخرفية `alt=""`، كل زر له `aria-label`، حلقة التركيز خضراء `2px`، وتخطّي للمحتوى.
- **الأداء:** لا طلبات خارجية (خطوط ذاتية الاستضافة)، صور `webp` بحجم ١٢٠٠×١٢٠٠ (٥٠–٢٠٠ ك.ب)، `loading="lazy"`.
- **الحركة:** احترام `prefers-reduced-motion` (موجود في `globals.css`).

---

## ٦. المكوّنات

### ٦-١ `Header`

ترويسة لاصقة. **الكلاسات:** `sticky top-0 z-20 border-b border-ink/10 bg-canvas/90 backdrop-blur-md`، وداخلها `mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3`.

- يمين/يسار حسب اللغة: رابط الشعار (أيقونة 34px + اسم SVG بارتفاع 22px + وسم `kicker` بحجم 10px حروف كبيرة `ink/55`) وزر اللغة.
- الرابط له `aria-label` بصيغة «الاسم — القائمة».
- **Props:** `locale`, `basePath?` (للفروع، يبادئ الروابط بـ `/branch-2`).
- **يتغيّر لكل عميل:** الشعار (`BrandMark`) والـ `kicker` من `site.ts`.

### ٦-٢ `LocaleSwitcher`

زر شكله حبّة. يبدّل **مقطع اللغة فقط** ويبقي القارئ في نفس الصفحة (`/ar/desserts` ← `/en/desserts`).
**الكلاسات:** `text-eyebrow uppercase inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-ink/20 px-4 hover:border-ink/50 hover:text-botanical transition-colors duration-200`.

- نصه اسم اللغة الأخرى («English» / «العربية») و`hrefLang` و`aria-label` من القاموس.

### ٦-٣ `BrandMark`

غلاف على `next/image` لثلاث نسخ من الشعار: `icon` و`wordmark` و`full`.

- تُحدَّد **الارتفاع** فقط والعرض يُحسب من النسبة الأصلية للملف (`SOURCES` في الملف: عدّل الأبعاد عند تبديل الشعار).
- الشعارات SVG تأخذ لونها من `currentColor` (تتلوّن بـ `text-ink` أو `text-canvas`)، فلازم يكون الملف مكتوباً بـ `currentColor`.
- `alt=""` يعني زخرفي، وتصير `aria-hidden` تلقائياً.

### ٦-٤ Hero (داخل `page.tsx`)

شفاف، النمط يظهر خلفه. `mx-auto max-w-3xl px-4 py-16 text-center sm:py-24`.

1. `BrandMark full` بارتفاع **132px**، `priority`.
2. سطر `eyebrow` بلون `botanical` (الـ tagline).
3. `<h1>` بخط العرض: `text-h2` على الجوال و`sm:text-h1`.
4. كتلة القصة `max-w-md`: عنوان eyebrow بلون `ink/50`، ونص `text-caption text-ink/70`.

### ٦-٥ `CategoryNav` (عميل)

شريط chips لاصق تحت الترويسة: الغلاف `sticky top-[3.75rem] z-10`، والمكوّن `border-b border-ink/10 bg-canvas/95 backdrop-blur-sm`.

- القائمة: `no-scrollbar mx-auto flex max-w-3xl gap-2 overflow-x-auto px-4 py-3`، مع `dir` من اللغة.
- **الـ chip:** `min-h-11 rounded-full px-4 text-caption whitespace-nowrap`.
  - نشط: `bg-ink text-canvas` + `aria-current="true"`.
  - غير نشط: `border border-ink/15 text-ink/70` وعند المرور `border-ink/40 text-ink`.
- **السلوك:**
  - `IntersectionObserver` بـ `rootMargin: "-140px 0px -65% 0px"`: القسم اللي يعبر الشريط تحت الترويسة يصير نشطاً (يؤخذ الأعلى).
  - الـ chip النشط يُمرَّر لمنتصف الشريط بـ `scrollTo({behavior:"smooth"})`، وهذا مهم على جوال ٣٦٠px.
  - الروابط `#id` تستخدم تمرير المتصفح الأصلي (بدون JS).

### ٦-٦ `SearchFilter` (عميل، يُفعَّل بـ `ENABLE_SEARCH`)

بحث وفلترة على المنيو المرسوم مسبقاً من السيرفر، بدون شبكة وبدون فهرس.

- **الحقل:** `type="search"`، `w-full rounded-full border border-ink/20 bg-cream/40 py-3 ps-5 pe-5`، عند التركيز `border-botanical` بدون outline. له `<label class="sr-only">`.
- **فلاتر الشارات:** `<fieldset class="mt-4 min-w-0">` + `<legend class="sr-only">`، وشريط أفقي قابل للتمرير `-mx-4 px-4`. الـ `min-w-0` على الـ fieldset **ضروري**، وإلا يتجاهل المتصفح التمرير ويكسر عرض الصفحة.
  - زر الفلتر: نفس الـ chip لكن النشط `bg-botanical text-canvas`، و`aria-pressed`.
  - تظهر فقط الشارات **الموجودة فعلاً** في المحتوى (لا chips فاضية).
- **عدّاد النتائج:** `<p aria-live="polite" class="mt-4 h-5 text-caption text-ink/55">` بارتفاع ثابت `h-5` كي لا يقفز التخطيط.
- **لا نتائج:** صندوق `rounded-xl border border-ink/10 bg-cream/50 px-6 py-16 text-center` فيه عنوان `text-h3` وتلميح `text-caption`.
- **التطبيع (`normalize`)** مهم للعربي: يوحّد الحالة، ويحذف التشكيل والتطويل، ويوحّد الألف (آأإ←ا) والياء (ى←ي) والتاء المربوطة (ة←ه). فيطابق «شاورما» مع «شاورمة» و«احمر» مع «أحمر».
- المطابقة على الاسم والوصف. الفلاتر **تراكمية (AND)**. يُستخدم `useDeferredValue` لسلاسة الكتابة.

### ٦-٧ `MenuCategory`

قسم واحد. `<section id aria-labelledby class="scroll-mt-32">`.

- الترويسة: `border-b border-ink/15 pb-4`، العنوان `<h2 class="font-display text-h2">`، والوصف الاختياري `text-caption text-ink/65 mt-2 max-w-prose`.
- الأصناف: `<ul class="divide-y divide-ink/10">`.

### ٦-٨ `MenuItemCard` — قلب الواجهة

سطر صنف. تصميمه **يقبل الصورة وعدمها**: بلا صورة يظهر كمنيو مطبوع كلاسيكي، ومع صورة تظهر مصغّرة بدون إزاحة أي شي.
**الغلاف:** `group relative flex gap-4 py-5 transition-opacity duration-300`، وغير المتوفر `opacity-55`.

| العنصر          | الكلاسات                                                                              |
| --------------- | ------------------------------------------------------------------------------------- |
| صف الاسم والسعر | `flex flex-wrap items-baseline gap-x-2 gap-y-1`                                       |
| الاسم `<h3>`    | `text-h4 font-semibold`                                                               |
| السعر `<p>`     | `shrink-0 font-semibold tabular-nums`                                                 |
| الوصف           | `text-caption text-ink/65 mt-1.5 max-w-prose`                                         |
| السعرات         | `text-ink/45 mt-1.5 text-[0.6875rem] tracking-[0.04em] uppercase tabular-nums`        |
| حاوية الشارات   | `mt-3 flex flex-wrap items-center gap-1.5`                                            |
| «غير متوفر»     | `text-ink/50 text-[0.6875rem] leading-none font-semibold tracking-[0.04em] uppercase` |

**الخط المنقّط (`.menu-leader`):** بين الاسم والسعر، عنصر flex بحدّ سفلي منقّط، فينعكس تلقائياً مع RTL.
**الـ flex-wrap مقصود:** لو الاسم طويل ولفّ، الاسم والخط والسعر يروحون **كوحدة** للسطر الثاني. بدونه ينفصل الخط عن السعر لأن `align-self:end` يسحبه لأسفل. هذا خلل حقيقي اكتُشف لما كبّرنا الصورة.
**قواعد العرض:** السعر والخط يظهران فقط إذا `SHOW_PRICES` والصنف فيه سعر. السعرات إذا `SHOW_CALORIES` والصنف فيه قيمة. صنف بدون سعر يبقى نظيفاً.

### ٦-٩ `MenuItemImage` (عميل)

مصغّرة بزر، وعند الضغط تفتح الصورة كاملة في نافذة.

- **المصغّرة:** `size-28 sm:size-36` (112 / 144px)، `rounded-xl`، `object-cover`، `loading="lazy"`، `quality=90`، `sizes="(min-width: 640px) 144px, 112px"`، وتكبير خفيف عند المرور `group-hover:scale-105` (٣٠٠ms). الزر له `aria-label` («اضغط لتكبير الصورة») والصورة نفسها `alt=""`.
- **النافذة:** `role="dialog" aria-modal="true" aria-label={اسم الصنف}`، طبقة `fixed inset-0 z-50 bg-ink/80 backdrop-blur-sm p-6` في المنتصف.
  - الصورة: `max-h-[80vh] max-w-full rounded-2xl object-contain shadow-2xl`، وتحتها `figcaption` باسم الصنف بالأبيض.
  - زر الإغلاق: `absolute end-5 top-5 size-11 rounded-full bg-canvas text-ink shadow-lg` وعليه `×`، له `aria-label`.
  - **السلوك:** الضغط على الخلفية أو `Escape` يغلق. التركيز ينتقل لزر الإغلاق عند الفتح ويرجع للمصغّرة عند الإغلاق.

### ٦-١٠ `Badge`

شارة صغيرة `inline-flex rounded-full px-2.5 py-1 text-[0.6875rem] leading-none font-semibold tracking-[0.04em] whitespace-nowrap uppercase`.

- **تمييز (`new`, `popular`):** `bg-botanical text-canvas`. باقي الشارات (نباتي، حار…) رمادية خفيفة: `border border-ink/15 bg-cream/70 text-ink/70`.
- السبب: لون التمييز محدود بـ ١٠٪ من السطح، فما يلبسه إلا شارتا الانتباه.
- الشارات المتاحة (`lib/types.ts`): `new, popular, vegetarian, vegan, spicy, gluten-free`. لإضافة شارة: أضفها في `BADGES` وفي `badges` بالقاموسين.

### ٦-١١ `Footer`

`bg-ink text-canvas mt-20`، داخله `mx-auto max-w-3xl px-4 py-14`.

1. الشعار الكامل بارتفاع 92px بلون `text-canvas`.
2. الـ tagline `font-display text-h3 mt-6`.
3. قائمة تعريف `dl`: العنوان والساعات، `text-caption text-canvas/70 grid gap-x-8 gap-y-3 sm:grid-cols-2 mt-8`، و`dt` بـ `sr-only`.
4. قسم الاعتماد (`SpotCredit`).
5. حقوق النشر `text-caption text-canvas/45 mt-10`: «© السنة الاسم — حقوق». السنة تُحسب وقت البناء.

### ٦-١٢ `SpotCredit`

**خاص بوكالة سبوت، غير قابل للنقل كما هو.** يعرض شعار الوكالة مع زر «تواصل معنا». لون الزر مكتوب ثابتاً في الملف (`#FF5A00`) ورابط الوكالة كذلك، وهذا **الاستثناء الوحيد** لقاعدة «ما في لون خارج التوكنز».
لعميل جديد: استبدله باعتماد وكالتك (شعار + زر بنفس الأبعاد `min-h-11 rounded-full px-5`) أو احذف استدعاءه من `Footer` ونصوصه من القاموس (`siteBy`, `spotContactUs`).

### ٦-١٣ صفحة القسم `[category]`

رابط عميق للـ QR والمنشورات. `mx-auto max-w-3xl px-4 py-10 sm:py-14`:

- رابط «العودة للقائمة»: `text-eyebrow text-ink/55 hover:text-botanical min-h-11 uppercase`.
- الورقة البيضاء بنفس مواصفات الصفحة الرئيسية (`mt-4`) وفيها `MenuCategory` واحد.
- مولّدة بـ `generateStaticParams`: صفحة لكل قسم لكل لغة، و`dynamicParams = false`.

### ٦-١٤ `not-found`

صفحة ٤٠٤ بمنتصف الشاشة: `max-w-3xl px-4 py-28 text-center`، عنوان `font-display text-h2`، نص `text-caption text-ink/60 max-w-sm`، وزر `bg-ink text-canvas rounded-full px-6 text-eyebrow uppercase`. **تتكلم اللغة الافتراضية** (لأن `notFound()` ما يوصّل `params`).

### ٦-١٥ رابط التخطّي

أول عنصر في `<body>`: `sr-only` ويظهر بالتركيز `focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 bg-ink text-canvas rounded-full px-5 py-3`، يقفز إلى `#menu`.

---

## ٧. المحتوى والبيانات

### ٧-١ النموذج (`lib/types.ts`)

```ts
interface MenuItem {
  id: string; // إلزامي، ثابت، يتطابق بين العربي والإنجليزي
  name: string; // إلزامي
  description?: string;
  price?: { amount: number; currency: "SAR" };
  calories?: number;
  image?: string; // "/menu/xxx.webp"
  badges?: Badge[];
  available?: boolean; // false = باهت + «غير متوفر»
  excludeFrom?: string[]; // فروع لا يظهر فيها
  branchOrder?: Record<string, number>;
}
interface MenuCategory {
  id: string;
  name: string;
  description?: string;
  items: MenuItem[];
  branchOrder?: Record<string, number>;
}
type Menu = MenuCategory[];
```

### ٧-٢ قواعد لا تُكسر

1. **كل `id` موجود في الملفين `menu.ar.ts` و`menu.en.ts` بنفس الكتابة.** منه يشتغل تبديل اللغة. تحقق قبل أي نشر.
2. `id` بحروف إنجليزية صغيرة وشرطات (`iced-latte`) وما يتغيّر بعد النشر.
3. اسم الملف **للصورة** يطابق الصنف، وما يُعاد استخدام اسم ملف لصنف ثاني (سبّب لنا التباساً سابقاً: ملف اسمه `...pizza-disc` كان فعلاً لصورة الفلات).
4. مشاركة صورة بين أصناف متشابهة (مثل V60 بارد/حار) قرار مقبول ومذكور في رأس الملف.
5. السعر **رقم واحد في الملفين**؛ العرض يتكفّل بالأرقام (٣٢ بالعربي، 32 بالإنجليزي).
6. العملة تُكتب `"SAR"` في البيانات، ونص العملة المعروض من القاموس (`currency`).

### ٧-٣ الفروع (Branches)

منيو بأصناف مختلفة لكل فرع، **بنفس الواجهة ومصدر المحتوى**:

- `lib/branches.ts`: `BRANCHES = ["main", "branch-2"]` و`DEFAULT_BRANCH`.
- الصنف أو القسم يُخفى عن فرع بـ `excludeFrom: ["branch-2"]`. قسم يفرغ يختفي كاملاً (ما تظهر ترويسة بلا أصناف).
- صنف خاص بفرع واحد: `excludeFrom: ["main"]` (مثل «قهوة اليوم»).
- ترتيب الفرع غير الأساسي: `branchOrder: { "branch-2": 1 }` على القسم أو الصنف (الأقل أولاً). **الفرع الأساسي دائماً بترتيب الملف.**
- كل فرع له شجرة مسارات خاصة (`app/branch-2/[locale]/...`) كي لا تتغيّر روابط الفرع الأساسي (`/ar`, `/en`)، ويأخذ `basePath` في `Header` و`LocaleSwitcher` والـ canonical والـ sitemap.
- فرع جديد: أضفه لـ `BRANCHES`، انسخ شجرة `app/branch-2` باسمه، وعدّل `BASE_PATH` و`BRANCH` فيها، ثم ضع `excludeFrom` على الأصناف.

### ٧-٤ الأعلام (`lib/config.ts`)

| العلم           | الأثر                                                                |
| --------------- | -------------------------------------------------------------------- |
| `SHOW_PRICES`   | إظهار الأسعار والخط المنقّط                                          |
| `SHOW_CALORIES` | إظهار السعرات (مطلوبة نظامياً في منيو السعودية)                      |
| `ENABLE_SEARCH` | البحث وفلاتر الشارات، وإذا أُطفئ تُرسم الأقسام مباشرة بدون تغيير آخر |

### ٧-٥ تنسيق الأرقام (`lib/i18n.ts`)

- الأسعار والسعرات تُنسَّق بـ `Intl.NumberFormat`: العربي `ar-SA` (أرقام هندية ٣٢)، والإنجليزي `en-US`.
- كسور السعر تظهر فقط إذا فيه كسر (`26` لا `26.00`).
- ⚠️ لو العميل يبي **أرقاماً غربية** في العربي، غيّر `ar-SA` إلى `ar-SA-u-nu-latn` في `formatPrice` و`formatCalories`.
- الجمع في عدّاد النتائج مضبوط للعربي: «صنف واحد» / «صنفان» / «٥ أصناف» (ملاحظة: للأعداد من ١١ فما فوق قواعد العربي تختلف، الدالة الحالية تكفي لمنيو عادي).

### ٧-٦ صور الأصناف

- الصيغة: **webp مربّع ١٢٠٠×١٢٠٠**، جودة ~٨٢، والحجم الطبيعي ٥٠–٢٠٠ ك.ب.
- تُوضع في `public/menu/` وتُربط بـ `image: "/menu/اسم.webp"`.
- أمر التحويل المعتمد:
  ```js
  sharp(src).resize(1200, 1200, { fit: "cover" }).webp({ quality: 82 }).toFile(out);
  ```
- صورة غير مربّعة: اقتصّها يدوياً (`extract`) بحيث يبقى الطبق كاملاً قبل `resize`، لا تترك `cover` يقصّ تلقائياً من المنتصف.
- بعد أي تعديل، تحقق أن كل مسار `image:` له ملف فعلي.

---

## ٨. SEO والمشاركة

- **Metadata لكل لغة:** `title.default` و`template: "%s · الاسم"`، `description`، `applicationName`، `openGraph` (`ar_SA` / `en_US`)، `twitter: summary_large_image`.
- **hreflang:** `alternates.languages` لكل لغة مع `x-default`، و`canonical` لكل صفحة (للفرع يبدأ بـ `basePath`).
- **JSON-LD** (`lib/schema.ts`): `Restaurant` ← `Menu` ← `MenuSection` ← `MenuItem` مع `Offer` (السعر، `InStock`/`OutOfStock`) فقط إذا فيه سعر. عدّل `servesCuisine` لكل عميل.
- **`sitemap.ts` و`robots.ts`:** يمرّان على كل فرع ولغة وقسم، ويحملان البدائل اللغوية.
- **صورة المشاركة** (`opengraph-image.tsx`): ١٢٠٠×٦٣٠، كريم + شعار + اسم + tagline + خط أخضر ٩٠×٣px + kicker. تُبنى وقت البناء لكل لغة. تحتاج ملفات `.woff` في `app/og/`، ويُستبدل `currentColor` بقيمة صريحة لأن المحرك ما يفهمه.
- `viewport.themeColor` = لون الخلفية (`#f8e9d1`). غيّره مع التوكن.
- `site.url` لازم يطابق النطاق النهائي، وإلا تطلع روابط المشاركة والـ sitemap غلط.

---

## ٩. الأصول (Assets)

| الملف                           | الاستخدام                   | ملاحظة                                                                  |
| ------------------------------- | --------------------------- | ----------------------------------------------------------------------- |
| `public/brand/icon.svg`         | أيقونة الترويسة             | 48×60، `currentColor`                                                   |
| `public/brand/wordmark.svg`     | اسم العلامة                 | 137×63، `currentColor`                                                  |
| `public/brand/logo-full.svg`    | hero والفوتر وصورة المشاركة | 137×127، `currentColor`                                                 |
| `public/brand/leaf-pattern.svg` | نمط الخلفية                 | الملف 92×148، غصون `#426337` بشفافية 0.4 على شفاف، ويُعرض ببلاط 140×140 |
| `app/icon.svg`                  | favicon                     |                                                                         |
| `public/menu/*.webp`            | صور الأصناف                 | القسم ٧-٦                                                               |

**عند تبديل الشعار:** حدّث `SOURCES` في `BrandMark.tsx` بالأبعاد الأصلية للملفات الجديدة، وتأكد أن الـ SVG يستخدم `currentColor`. النمط الخلفي لازم يتناغم مع شعار العميل: استخدم رمزاً من هويته بلونه وشفافية منخفضة، بحيث يُحَس ولا يظهر كعنصر منافس.

---

### ٩-١ ما لا يُنقل لعميل آخر (خاص بوزّاب)

- **`SpotCredit`** وألوانه وروابطه، ومفاتيح `siteBy` و`spotContactUs`.
- **نص الـ story** و`tagline` و`kicker` والأسماء في `site.ts`.
- **نمط الأوراق** والشعارات والخطوط (هوية وزّاب).
- **`placeholderNotice`** («الأسعار مبدئية…»): أزله أو عدّله بعد اعتماد العميل.
- **بيانات الاتصال المؤقتة** (`+966500000000` وعلامات `TODO` في `site.ts`).
- **ملفات `branch-2`** إن كان العميل بفرع واحد (احذف المسار وأزل الفرع من `BRANCHES`).
- محتوى `menu.*.ts` كله.

---

## ١٠. قائمة تحقق قبل التسليم

- [ ] `npm ci && npm run build` ينجح بدون أخطاء.
- [ ] `npx prettier --check .` نظيف.
- [ ] كل `id` متطابق بين `menu.ar.ts` و`menu.en.ts` (نفس العدد ونفس الترتيب). فحص جاهز:

  ```js
  // node check-ids.js
  const fs = require("fs");
  const load = (p) => {
    const s = fs
      .readFileSync(p, "utf8")
      .replace(/^import type[\s\S]*?;\s*/m, "")
      .replace(/export const \w+: Menu =/, "module.exports =");
    const m = { exports: {} };
    new Function("module", s)(m);
    return m.exports.flatMap((c) => c.items.map((i) => i.id));
  };
  const a = load("content/menu.ar.ts"),
    b = load("content/menu.en.ts");
  console.log(a.length, b.length, JSON.stringify(a) === JSON.stringify(b) ? "OK" : "MISMATCH");
  ```

- [ ] كل مسار `image:` له ملف في `public/menu/`.
- [ ] الأسعار متطابقة بين اللغتين، وأُجريت مقارنة مع منيو العميل المطبوع.
- [ ] `/ar` و`/en` وصفحة قسم و`/sitemap.xml` و`/robots.txt` تشتغل.
- [ ] تبديل اللغة يبقي القارئ في نفس الصفحة.
- [ ] جرّب على جوال ٣٦٠px: لا تمرير أفقي للصفحة، الشريط يمرَّر، النافذة تفتح وتُغلق بالزر وبـ Escape.
- [ ] الوصولية: التنقل بلوحة المفاتيح، رابط التخطّي، التباين مقبول.
- [ ] معاينة المشاركة في واتساب تظهر بصورة العميل.
- [ ] `site.url` = النطاق النهائي، ومعلومات الاتصال حقيقية.
- [ ] لا يوجد `TODO` متبقٍ في `content/site.ts`.

---

## ١١. ملاحظات تشغيلية من التجربة

- **استخدم `npm ci` وليس `npm install`** للتحقق والبناء. `npm install` بإصدار npm أقدم يعيد كتابة `package-lock.json` (يحذف حقول `libc`) فيلوّث الكوميت. `npm ci` ما يعدّل الملف أبداً.
- **Next.js 16 فيه تغييرات** عن اللي تعرفه. اقرأ الدليل في `node_modules/next/dist/docs/` قبل كتابة كود جديد (مذكور في `AGENTS.md`). مثلاً أنواع `PageProps` و`LayoutProps` عامة ومولّدة وقت البناء، فتظهر كأخطاء لو شغّلت `tsc` وحده قبل `next build`.
- **أي push على `main` ينشر إنتاجياً**، وأي فرع آخر يعطي معاينة. تعديل الأسعار يستاهل فحص قبل الدمج.
- نمط الإضافة السريعة للصنف: انسخ كتلة صنف قائم في **الملفين** بنفس `id`، وغيّر الاسم والسعر والوصف، وأضف الصورة إن وُجدت.
