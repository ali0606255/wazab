# Menu Kit — حزمة واجهات المنيو لأي عميل

واجهات منيو الزبون (الموقع) مفصولة عن أي هوية. تنسخ المجلد مرة واحدة لموقعك، وبعدها كل عميل يُعرَض بهويته وأصنافه من **ملف بيانات واحد** يكتبه تطبيق صاحب المحل. بدون إعادة بناء وبدون كود لكل عميل.

مستخرجة من موقع وزّاب (Next.js 16 + React 19 + Tailwind v4). التفاصيل التصميمية الكاملة في `docs/MENU-TEMPLATE.md`.

## كيف تتوزع الأدوار

```
 تطبيق الآيفون (صاحب المحل)          الموقع (الزبون)
 ───────────────────────────        ───────────────────────────
 يضيف أصنافه وأقسامه        ─┐
 يختار هويته (ألوان/شعار)    ─┼─►  قاعدة بياناتك  ─►  loadTenant(slug)
 يضغط «نشر»                 ─┘     MenuData JSON        │
                                                          ▼
                                        parseMenuData  ─►  <MenuPage />
                                        (يتحقق وينظّف)     يرسم المنيو بهوية العميل
```

- **التطبيق** يكتب وثيقة `MenuData` (القسم ٢) ولا يعرف شيئاً عن الواجهة.
- **الموقع** يقرأها ويرسمها. هذه الحزمة هي الجزء الأيمن فقط.
- **قاعدة البيانات والتخزين والتطبيق** من عندك، الحزمة ما تفرض شيئاً منها.

## ١. التركيب في موقعك

يفترض موقعاً بـ Next.js 16 (App Router) وTailwind v4.

1. انسخ مجلد `menu-kit/` (أو `src/` و`styles/` منه) داخل مشروع الموقع.
2. في ملف الـ CSS الرئيسي، بعد `@import "tailwindcss"`:
   ```css
   @import "tailwindcss";
   @import "../menu-kit/styles/menu-kit.css";
   @source "../menu-kit/src";
   ```
   (المسارات نسبة لمكان ملف الـ CSS). سطر `@source` ضروري كي يولّد Tailwind الأصناف المستخدمة داخل الحزمة.
3. اربط مصدر البيانات: افتح `examples/source.ts`. جسم `loadTenant(slug)` يقرأ حالياً ملفين نموذجيين، وتستبدله باستعلام واحد لقاعدتك. **أبقِ `parseMenuData` في المسار** فهو اللي يجعل بيانات أصحاب المحلات آمنة للعرض.
4. انسخ `examples/app/[tenant]/[locale]/` إلى `app/` عندك. فيه `layout.tsx` (يضبط `lang` و`dir` على `<html>`) و`page.tsx` (يعرض `<MenuPage>` ويولّد الـ metadata).
5. شغّل الموقع وافتح `/wzzab/ar` و`/bunna/en` (العميلان النموذجيان).

للتجربة السريعة بدون قاعدة بيانات: ضع ملفات JSON في `examples/tenants/` وأضفها في `SAMPLE`.

## ٢. عقد البيانات (ما يكتبه التطبيق)

وثيقة JSON واحدة لكل عميل. النوع الكامل في `src/types.ts`.

```json
{
  "version": 1,
  "slug": "bunna",
  "locales": ["ar", "en"],
  "defaultLocale": "en",
  "currency": "AED",
  "digits": "latn",
  "brand": {
    "name": { "ar": "بُنّة", "en": "Bunna" },
    "kicker": { "en": "Roastery & specialty coffee" },
    "tagline": { "en": "Roasted this morning" },
    "address": { "en": "Dubai, UAE" },
    "hours": { "en": "6 AM – 10 PM" },
    "phone": "+971500000000",
    "instagram": "https://instagram.com/bunna"
  },
  "theme": {
    "colors": { "ground": "#14110f", "surface": "#1f1b18", "ink": "#f3ece2", "accent": "#e0952f" },
    "radius": "sharp"
  },
  "features": { "prices": true, "calories": false, "search": true },
  "categories": [
    {
      "id": "espresso",
      "name": { "ar": "إسبريسو", "en": "Espresso bar" },
      "items": [
        {
          "id": "flat-white",
          "name": { "ar": "فلات وايت", "en": "Flat white" },
          "description": { "en": "Double ristretto, silky milk." },
          "price": 18,
          "image": "https://cdn.example.com/bunna/flat-white.webp",
          "badges": ["popular"]
        }
      ]
    }
  ]
}
```

| الحقل                       | القاعدة                                                                                                                                           |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `version`                   | دائماً `1`. وثيقة بنسخة أخرى تُرفض (يُحفظ الباب لتغيير العقد لاحقاً).                                                                             |
| `slug`                      | حروف إنجليزية صغيرة وأرقام وشرطات، حتى ٦٣ حرفاً. هو مقطع الرابط.                                                                                  |
| `locales` / `defaultLocale` | من `ar` و`en`. العميل يقدر يقدّم لغة واحدة فقط.                                                                                                   |
| النصوص                      | كلها `{ "ar": "...", "en": "..." }`. اللغة الناقصة تسقط على `defaultLocale` ثم على أي لغة موجودة. الصنف يُكتب **مرة واحدة** وما يلزم تطابق ملفين. |
| `id` (قسم أو صنف)           | حروف صغيرة وأرقام وشرطات، فريد في الوثيقة، وما يتغيّر بعد النشر (يدخل في الروابط).                                                                |
| `price`                     | رقم بعملة العميل (`26` أو `12.5`). بدون سعر = يظهر الصنف بلا سعر.                                                                                 |
| `currency`                  | رمز ISO من ٣ أحرف. العملات الشائعة (الريال والدرهم والدينار والجنيه والدولار) لها رمز مكتوب بالعربي، وغيرها يظهر برمزه.                           |
| `digits`                    | `arab` أرقام هندية (٣٢) أو `latn` غربية (32) في الصفحة العربية.                                                                                   |
| `available`                 | `false` = الصنف باهت مع «غير متوفر حالياً».                                                                                                       |
| `badges`                    | `new` `popular` `vegetarian` `vegan` `spicy` `gluten-free`.                                                                                       |
| `hiddenIn`                  | لفروع: قائمة معرّفات فروع يُخفى فيها الصنف/القسم. يُمرَّر `branch` لـ `<MenuPage>`.                                                               |
| الترتيب                     | **ترتيب المصفوفة هو ترتيب العرض.** إعادة الترتيب في التطبيق = إعادة ترتيب المصفوفة.                                                               |
| الحدود                      | حتى ٢٠٠ قسم و٥٠٠ صنف، والنصوص مقصوصة (الاسم ١٢٠ حرفاً، الوصف ٦٠٠).                                                                                |

### التطبيق (Swift)

مخطط تقريبي للنماذج. **لم أجمّعه** (ما عندي Swift هنا)، فعامله كمرجع للشكل لا ككود جاهز:

```swift
typealias LocalizedText = [String: String]   // ["ar": "...", "en": "..."]

struct MenuData: Codable {
    var version = 1
    var slug: String
    var locales: [String]
    var defaultLocale: String
    var currency: String
    var digits: String?              // "arab" | "latn"
    var brand: Brand
    var theme: Theme
    var features: Features
    var categories: [Category]
}
struct Brand: Codable { var name: LocalizedText; var kicker, tagline, storyTitle, storyBody, address, hours, metaTitle, metaDescription: LocalizedText?; var phone, instagram, mapsUrl: String? }
struct Features: Codable { var prices = true, calories = false, search = true }
struct Category: Codable { var id: String; var name: LocalizedText; var description: LocalizedText?; var items: [Item]; var hiddenIn: [String]? }
struct Item: Codable {
    var id: String; var name: LocalizedText; var description: LocalizedText?
    var price: Double?; var calories: Int?; var image: String?
    var badges: [String]?; var available: Bool?; var hiddenIn: [String]?
}
struct Theme: Codable {
    struct Colors: Codable { var ground, surface, ink, accent: String; var onAccent, footerBg, footerFg: String? }
    struct Fonts: Codable { var display, body, arabic, stylesheetUrl: String? }
    struct Pattern: Codable { var url: String; var size: Int? }
    struct Logo: Codable { var mark, wordmark, full, onDark: String? }
    var colors: Colors; var fonts: Fonts?; var radius: String?; var pattern: Pattern?; var logo: Logo?
}
```

## ٣. الهوية (Theme)

ما يضبطه صاحب المحل من التطبيق، وكله يُطبَّق وقت العرض كمتغيرات CSS (`--mk-*`):

| الحقل                                  | شكله                                                                                                       |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `colors.ground`                        | لون خلفية الصفحة                                                                                           |
| `colors.surface`                       | لون «الورقة» اللي عليها المنيو                                                                             |
| `colors.ink`                           | لون النص                                                                                                   |
| `colors.accent`                        | لون التمييز الوحيد (الشارات والتركيز). يكفيه حوالي عُشر الشاشة                                             |
| `colors.onAccent`                      | نص فوق التمييز. **اختياري**، يُحسب تلقائياً (أبيض أو أسود حسب الأقرب تبايناً)                              |
| `colors.footerBg/footerFg`             | الفوتر. الافتراضي `ink` / `surface`                                                                        |
| `radius`                               | `sharp` حادة · `soft` ناعمة (الافتراضي) · `round` مستديرة                                                  |
| `fonts.display/body/arabic`            | قوائم خطوط CSS، مثل `"Cairo", sans-serif`                                                                  |
| `fonts.stylesheetUrl`                  | رابط Google Fonts لتحميلها: `https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap` |
| `pattern`                              | `{ "url": "...", "size": 140 }` نمط يتكرر خلف المحتوى، أو `null`                                           |
| `logo.mark / wordmark / full / onDark` | روابط صور: أيقونة الترويسة · اسم مصوّر يحل محل النص · الشعار الكبير للبداية · نسخة للفوتر الداكن           |

**الألوان تُقبل بصيغة hex فقط** (`#rgb` `#rrggbb` `#rrggbbaa`).

### تحقق التباين قبل النشر

`checkThemeContrast(theme)` يرجع الأزواج اللي تحت نسبة WCAG AA (٤٫٥:١): النص على الورقة، النص على الخلفية، نص التمييز، نص الفوتر. اعرضه في محرّر الهوية بالتطبيق ولا تسمح بنشر ثيم فيه تحذيرات، لأن ثيماً بتباين ضعيف يعني منيو لا يُقرأ. نفس المعادلة سهلة على Swift:

```
luminance = 0.2126·R + 0.7152·G + 0.0722·B   (لكل قناة: c ≤ 0.03928 ? c/12.92 : ((c+0.055)/1.055)^2.4)
ratio     = (Lأعلى + 0.05) / (Lأدنى + 0.05)    →   يجب ≥ 4.5
```

## ٤. التحقق والأمان

بيانات الهوية والمنيو **يكتبها أصحاب المحلات**، وتدخل في CSS وHTML. الحزمة تتعامل معها كبيانات غير موثوقة:

- `parseMenuData` يرمي `MenuDataError` عند أي وثيقة غير سليمة. في `examples/source.ts` يُلتقط الخطأ ويُسجَّل ويرجع `null`، فتعرض الصفحة ٤٠٤ بدل خطأ ٥٠٠ أو منيو مكسور. يقصّ النصوص، ويرفض المكرر، ويسقط المفاتيح الغريبة.
- الألوان hex فقط، والخطوط قائمة أسماء آمنة (أو `var(--...)`)، وروابط الصور `https://` أو نسبية `/...` فقط. `javascript:` و`data:` و`//host` ترفض كلها.
- رابط الخطوط يُقبل **من Google Fonts فقط**.
- أي قيمة مرفوضة تسقط على الافتراضي بدل أن تدخل CSS.
- الـ JSON-LD يهرّب `<` فلا يقدر اسم صنف يخرج من وسم `<script>`.

تبقى عليك في الموقع: رفع الصور على تخزين تتحكم فيه (لا تقبل رابطاً خارجياً عشوائياً إن أمكن)، وسياسة CSP لو تستخدمها.

## ٥. التخصيص حسب العميل

| بدون كود (في البيانات)                   | بتمرير خصائص لـ `<MenuPage>`                                                                 |
| ---------------------------------------- | -------------------------------------------------------------------------------------------- |
| الألوان، الزوايا، الخطوط، الشعار، النمط  | `labels` تغيير أي نص واجهة لكل لغة: `{ en: { menu: "Our Menu", badges: { new: "Fresh" } } }` |
| أسماء الأقسام والأصناف والأوصاف والأسعار | `notice` ملاحظة تحت المنيو (مثل «الأسعار شاملة الضريبة»)                                     |
| تشغيل الأسعار والسعرات والبحث            | `footerExtra` أي شي تحبه في الفوتر (اعتماد منصتك، روابط)                                     |
| معلومات التواصل والعنوان والساعات        | `branch` لإخفاء ما هو مخصص لفرع آخر                                                          |

صفحة قسم واحد (رابط عميق لـ QR): مرّر `categoryId` و`backHref`.

## ٦. الروابط والنطاقات

المثال يخدم `/{slug}/{locale}`: `/bunna/en`. لعميل بنطاقه الخاص لاحقاً، يترجم الـ proxy/middleware في موقعك النطاق إلى `slug` ثم يمرر نفس المسار، وبقية الحزمة ما تتغيّر. التحديث بعد أن يضغط صاحب المحل «نشر»: إما `revalidatePath`/`revalidateTag` من نقطة تستدعيها خلفيتك، أو `export const revalidate = 60`. (هذا إرشاد، المثال الحالي ثابت بالكامل ولم أجرّب إعادة التحقق.)

## ٧. ما تغطيه الحزمة وما لا تغطيه

**تغطي:** ترويسة لاصقة، بداية (hero)، شريط أقسام يتتبع التمرير، بحث عربي ذكي (يتجاهل التشكيل والهمزات والتاء المربوطة)، فلاتر الشارات، أقسام وأصناف مع صور مصغّرة ونافذة تكبير، فوتر، صفحة قسم، RTL كامل، SEO (metadata وhreflang وJSON-LD).

**لا تغطي:** سلة أو طلب أو دفع، لوحة تحرير الأصناف (في تطبيقك)، لغات غير العربية والإنجليزية (النوع `Locale` في `types.ts` والقاموس في `i18n.ts` هما موضع الإضافة)، تحسين الصور (تستخدم `<img>` عادي لأن الروابط من العملاء، فارفع صوراً مضغوطة بحجم معقول، ١٢٠٠×١٢٠٠ webp يكفي).

**قيود تصميمية:** ارتفاع الترويسة ثابت `3.75rem` لأن شريط الأقسام يلصق تحتها، فلا تكبّر الشعار فوق ٣٤px.

## ٨. ما اختُبر فعلاً

على Next.js 16.2.11 وTailwind 4 وChromium (محاكاة جوال):

- **١٦ مجموعة اختبار منطق** (تنظيف الثيم الخبيث، رفض الوثائق، الرجوع للغة الافتراضية، الفروع، تنسيق الأرقام والعملات والجمع العربي، منع الخروج من وسم JSON-LD).
- **١٩ فحصاً تفاعلياً** في المتصفح: البحث العربي والفلاتر، نافذة الصورة (Escape والخلفية وإرجاع التركيز)، الضغط على شريحة قسم، تبديل اللغة، أرقام وعملة كل عميل، وتقليل الحركة.
- **صفر تمرير أفقي** في ٢٠ تركيبة (عميلان × لغتان × عروض ٣٢٠ إلى ١٢٨٠px).
- بناء الإنتاج، `tsc`، وESLint نظيفة.

**لم يُختبر:** Safari على آيفون الحقيقي، قارئات الشاشة فعلياً (فقط خصائص الوصولية)، قاعدة بيانات حقيقية، إعادة التحقق عند النشر، وكود Swift أعلاه.

## ٩. عيوب وجدتها في موقع وزّاب أثناء الاستخراج

أصلحتها في الحزمة، **وما لمست موقع وزّاب** لأنها خارج الطلب. تستحق إصلاحاً هناك:

1. **الضغط على قسم يترك فراغاً ~١٣٠px** فوق عنوانه: إزاحتان تتراكمان (`scroll-padding` على الصفحة + `scroll-mt-32` على القسم = ٢٦٤px بدل ١٣٦).
2. **الشريحة النشطة تتوقف عن متابعة التمرير** بعد بحث بلا نتائج ثم مسحه (المراقب يبقى على أقسام انحذفت).
3. **Escape يغلق نافذة الصورة بدون إرجاع التركيز** للمصغّرة (مستخدم لوحة المفاتيح يضيع مكانه).
