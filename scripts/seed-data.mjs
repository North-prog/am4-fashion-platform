/**
 * Demo content for a fresh install. Everything here is ordinary data: replace it through the
 * admin dashboard (Phase 4) or by editing this file and re-running `npm run db:seed:*`.
 * Illustrated placeholders are used for images until real photography is uploaded
 * (set `src` on any media item to a photo URL).
 */
const L = (en, fa) => ({ en, fa });
const img = (art, tone, en, fa, extra = {}) => ({ art, tone, alt: L(en, fa), ...extra });

export const settings = {
  brand: { name: L("AM4", "AM4"), tagline: L("Garments made for one person, and one moment.", "لباس‌هایی برای یک نفر، و یک لحظه."), monogram: "AM4" },
  designer: { name: L("The Designer", "طراح"), title: L("Founder & Creative Director", "بنیان‌گذار و مدیر خلاق") },
  contact: {
    email: "",
    phone: "",
    whatsapp: "",
    address: L("", ""),
    hours: L("", ""),
    internationalNote: L(
      "We work with clients worldwide through video consultations and a guided self-measurement process. Garments ship insured with tracking.",
      "با مشتریان سراسر جهان از طریق مشاوره تصویری و راهنمای اندازه‌گیری شخصی کار می‌کنیم. لباس‌ها با بیمه و کد رهگیری ارسال می‌شوند."),
  },
  social: [],
  theme: {
    colors: { paper: "#f6f2ec", surface: "#ece5db", ink: "#1b1916", muted: "#6f675d", line: "#dcd3c7", accent: "#7a5c3e", accentInk: "#f6f2ec" },
    fonts: { display: "cormorant", body: "manrope", persian: "vazirmatn" },
  },
  commerce: { currency: "USD", units: "metric", shipsInternationally: true },
  seo: {
    title: L("AM4 — Custom fashion and bespoke tailoring", "AM4 — طراحی مد و دوخت سفارشی"),
    description: L("Made-to-measure gowns, bridal, tailoring and one-of-a-kind garments, designed with you and sewn by hand.",
      "لباس شب، عروس، کت و شلوار و لباس‌های منحصربه‌فرد، طراحی‌شده با شما و دوخته‌شده با دست."),
  },
};

export const categories = [
  { id: "cat-women", slug: "women", name: L("Women", "زنانه"), art: "dress", tone: "#e6ddd1", featured: true },
  { id: "cat-men", slug: "men", name: L("Men", "مردانه"), art: "suit", tone: "#ddd5ca", featured: true },
  { id: "cat-bridal", slug: "bridal", name: L("Bridal & Wedding", "عروس و مراسم"), art: "bridal", tone: "#efe9e1", featured: true },
  { id: "cat-evening", slug: "evening", name: L("Evening & Occasion", "شب و مناسبت‌ها"), art: "gown", tone: "#d9cfc2", featured: true },
  { id: "cat-tailoring", slug: "tailoring", name: L("Formal Tailoring", "دوخت رسمی"), art: "coat", tone: "#d3cabe", featured: true },
  { id: "cat-casual", slug: "casual", name: L("Everyday & Casual", "روزمره"), art: "shirt", tone: "#e4ded4", featured: true },
  { id: "cat-experimental", slug: "experimental", name: L("Experimental", "تجربی"), art: "kaftan", tone: "#cfc4b6", featured: false },
  { id: "cat-women-dresses", slug: "women-dresses", parent: "cat-women", name: L("Dresses", "پیراهن‌ها"), art: "dress", tone: "#e6ddd1" },
  { id: "cat-women-skirts", slug: "women-skirts", parent: "cat-women", name: L("Skirts", "دامن‌ها"), art: "skirt", tone: "#e6ddd1" },
  { id: "cat-men-jackets", slug: "men-jackets", parent: "cat-men", name: L("Jackets", "کت‌ها"), art: "jacket", tone: "#ddd5ca" },
  { id: "cat-men-shirts", slug: "men-shirts", parent: "cat-men", name: L("Shirts", "پیراهن مردانه"), art: "shirt", tone: "#ddd5ca" },
];

export const collections = [
  { id: "col-nocturne", slug: "nocturne", season: "FW", year: 2026, featured: true,
    title: L("Nocturne", "نوکتورن"), subtitle: L("Evening wear in silk, velvet and shadow", "لباس شب در ابریشم، مخمل و سایه"),
    description: L("A collection drawn after dark: long lines, deep folds and fabrics that change with the light. Every piece is cut to measure.",
      "کالکشنی که پس از تاریکی طراحی شد: خطوط بلند، چین‌های عمیق و پارچه‌هایی که با نور تغییر می‌کنند. هر قطعه با اندازه‌های شما برش می‌خورد."),
    cover: img("gown", "#d6ccbf", "Nocturne column gown", "لباس شب ستونی نوکتورن"),
    gallery: [img("gown", "#d9cfc2", "Back drape detail", "جزئیات پشت"), img("jacket", "#d2c8bb", "Velvet jacket", "کت مخمل"), img("fabric", "#cfc5b8", "Silk charmeuse", "ابریشم شارموس")] },
  { id: "col-linen", slug: "linen-hours", season: "SS", year: 2026, featured: true,
    title: L("Linen Hours", "ساعت‌های کتان"), subtitle: L("Unhurried pieces for warm days", "قطعه‌هایی آرام برای روزهای گرم"),
    description: L("Washed linen, open collars and soft tailoring. Made for travel, for long lunches and for every day after.",
      "کتان شسته، یقه‌های باز و دوخت نرم. برای سفر، ناهارهای طولانی و هر روز پس از آن."),
    cover: img("shirt", "#e7e0d5", "Linen camp shirt", "پیراهن کتان"),
    gallery: [img("dress", "#e4ddd2", "Wrap dress", "پیراهن جلوباز"), img("trousers", "#e1d9cd", "Wide trousers", "شلوار گشاد")] },
  { id: "col-vows", slug: "vows", season: "Bridal", year: 2026, featured: true,
    title: L("Vows", "پیمان"), subtitle: L("Bridal gowns, built around the person who wears them", "لباس عروس، ساخته‌شده پیرامون کسی که آن را می‌پوشد"),
    description: L("From cathedral trains to a single line of crepe. Each bridal commission begins with a conversation and ends with a final fitting days before the wedding.",
      "از دنباله‌های بلند تا یک خط ساده از کرپ. هر سفارش عروس با گفتگو آغاز می‌شود و با پرو نهایی چند روز پیش از مراسم پایان می‌یابد."),
    cover: img("bridal", "#efe9e1", "Cathedral bridal gown", "لباس عروس با دنباله بلند"), gallery: [] },
  { id: "col-classics", slug: "atelier-classics", season: "Permanent", year: null, featured: false,
    title: L("Atelier Classics", "کلاسیک‌های آتلیه"), subtitle: L("The pieces we are asked for every season", "قطعه‌هایی که هر فصل سفارش داده می‌شوند"),
    description: L("A permanent collection of tailoring and wardrobe foundations, refined over years of fittings.",
      "مجموعه‌ای همیشگی از دوخت‌های رسمی و پایه‌های کمد لباس، اصلاح‌شده در طول سال‌ها پرو."),
    cover: img("coat", "#d4cbbf", "Cashmere coat", "پالتو کشمیر"), gallery: [] },
];

const m = (o) => o;
export const models = [
  m({ id: "mdl-column-gown", slug: "nocturne-column-gown", cat: "cat-evening", col: "col-nocturne", featured: true, priceType: "from", price: 240000, weeks: 8, complexity: 4,
    name: L("Column Gown", "لباس شب ستونی"), summary: L("A floor-length column with a draped open back.", "لباس بلند ستونی با پشت باز و چین‌دار."),
    description: L("Bias-cut silk charmeuse falls straight from a fitted bodice. The back is draped by hand at the first fitting.", "ابریشم شارموس اریب‌بری‌شده از بالاتنه‌ای فیت به‌صورت صاف فرو می‌افتد. پشت لباس در پرو اول با دست چین داده می‌شود."),
    details: [L("Silk charmeuse or crepe back satin", "ابریشم شارموس یا ساتن کرپ"), L("Hand-draped back", "پشت چین‌دار دست‌دوز"), L("Two fittings included", "دو جلسه پرو")],
    images: [img("gown", "#d6ccbf", "Column gown front", "نمای جلو"), img("gown", "#cdc2b4", "Column gown back", "نمای پشت"), img("fabric", "#d3c9bc", "Silk detail", "جزئیات ابریشم")] }),
  m({ id: "mdl-velvet-jacket", slug: "nocturne-velvet-jacket", cat: "cat-men-jackets", col: "col-nocturne", featured: true, priceType: "from", price: 145000, weeks: 6, complexity: 3,
    name: L("Velvet Dinner Jacket", "کت مخمل شب"), summary: L("Shawl collar, single button, half-canvassed.", "یقه شال، تک‌دکمه، نیم‌کانواس."),
    description: L("Cotton velvet with a satin-faced shawl collar. Cut to your measurements and finished by hand.", "مخمل نخی با یقه شال ساتن. بر اساس اندازه‌های شما برش خورده و با دست تکمیل می‌شود."),
    details: [L("Cotton or silk velvet", "مخمل نخی یا ابریشمی"), L("Half-canvas construction", "ساختار نیم‌کانواس")],
    images: [img("jacket", "#d2c8bb", "Velvet dinner jacket", "کت مخمل"), img("suit", "#cbc0b2", "Worn with trousers", "همراه شلوار")] }),
  m({ id: "mdl-silk-slip", slug: "nocturne-silk-slip", cat: "cat-women-dresses", col: "col-nocturne", featured: false, priceType: "from", price: 98000, weeks: 4, complexity: 2,
    name: L("Silk Slip Dress", "پیراهن ابریشمی"), summary: L("A bias slip with adjustable straps.", "پیراهن اریب با بند قابل تنظیم."),
    images: [img("dress", "#d9cfc2", "Silk slip dress", "پیراهن ابریشمی")] }),
  m({ id: "mdl-wrap-dress", slug: "linen-hours-wrap-dress", cat: "cat-women-dresses", col: "col-linen", featured: true, priceType: "from", price: 62000, weeks: 3, complexity: 2,
    name: L("Linen Wrap Dress", "پیراهن کتان جلوباز"), summary: L("Washed linen, tie waist, midi length.", "کتان شسته، کمربند گره‌ای، قد میدی."),
    details: [L("Choice of six washed linens", "انتخاب از شش رنگ کتان"), L("Pockets in the side seams", "جیب در درز پهلو")],
    images: [img("dress", "#e4ddd2", "Linen wrap dress", "پیراهن کتان"), img("fabric", "#e1dacf", "Washed linen", "کتان شسته")] }),
  m({ id: "mdl-camp-shirt", slug: "linen-hours-camp-shirt", cat: "cat-men-shirts", col: "col-linen", featured: true, priceType: "fixed", price: 28000, weeks: 2, complexity: 1,
    name: L("Camp Collar Shirt", "پیراهن یقه کمپ"), summary: L("An open collar shirt in linen or cotton poplin.", "پیراهن یقه‌باز از کتان یا پاپلین."),
    images: [img("shirt", "#e7e0d5", "Camp collar shirt", "پیراهن یقه کمپ")] }),
  m({ id: "mdl-wide-trousers", slug: "linen-hours-wide-trousers", cat: "cat-casual", col: "col-linen", featured: false, priceType: "from", price: 34000, weeks: 2, complexity: 1,
    name: L("Wide Trousers", "شلوار گشاد"), summary: L("High waist, wide leg, pressed pleats.", "کمر بلند، پاچه گشاد، پیلی اتوخورده."),
    images: [img("trousers", "#e1d9cd", "Wide trousers", "شلوار گشاد")] }),
  m({ id: "mdl-cathedral", slug: "vows-cathedral-gown", cat: "cat-bridal", col: "col-vows", featured: true, priceType: "quote", price: null, weeks: 16, complexity: 5,
    name: L("Cathedral Gown", "لباس عروس کلیسایی"), summary: L("Structured bodice, layered skirt and a cathedral-length train.", "بالاتنه ساختاریافته، دامن چندلایه و دنباله بلند."),
    description: L("Designed entirely with you. Fabric, lace and embellishment are chosen at consultation.", "به‌طور کامل با شما طراحی می‌شود. پارچه، تور و تزئینات در جلسه مشاوره انتخاب می‌شوند."),
    images: [img("bridal", "#efe9e1", "Cathedral gown", "لباس عروس"), img("sketch", "#ece6dd", "Design sketch", "طرح اولیه")] }),
  m({ id: "mdl-crepe-bridal", slug: "vows-minimal-crepe", cat: "cat-bridal", col: "col-vows", featured: false, priceType: "from", price: 320000, weeks: 12, complexity: 3,
    name: L("Crepe Sheath", "لباس عروس کرپ"), summary: L("A clean sheath in heavy crepe with a low back.", "لباس ساده از کرپ سنگین با پشت باز."),
    images: [img("gown", "#efe9e1", "Crepe sheath", "لباس کرپ")] }),
  m({ id: "mdl-two-piece", slug: "classics-two-piece-suit", cat: "cat-tailoring", col: "col-classics", featured: true, priceType: "from", price: 190000, weeks: 8, complexity: 4,
    name: L("Two-piece Suit", "کت و شلوار دوتکه"), summary: L("Made-to-measure suit with a full canvas option.", "کت و شلوار سفارشی با امکان کانواس کامل."),
    details: [L("Wool, wool-silk or linen", "پشم، پشم-ابریشم یا کتان"), L("Three fittings", "سه جلسه پرو"), L("Lapel, pocket and vent choices", "انتخاب یقه، جیب و چاک")],
    images: [img("suit", "#d4cbbf", "Two-piece suit", "کت و شلوار"), img("jacket", "#cdc3b6", "Jacket detail", "جزئیات کت")] }),
  m({ id: "mdl-cashmere-coat", slug: "classics-cashmere-coat", cat: "cat-tailoring", col: "col-classics", featured: true, priceType: "from", price: 220000, weeks: 8, complexity: 4,
    name: L("Cashmere Overcoat", "پالتو کشمیر"), summary: L("Belted, below the knee, in double-faced cashmere.", "کمربنددار، زیر زانو، از کشمیر دورو."),
    images: [img("coat", "#d4cbbf", "Cashmere overcoat", "پالتو کشمیر")] }),
  m({ id: "mdl-pleated-skirt", slug: "classics-pleated-skirt", cat: "cat-women-skirts", col: "col-classics", featured: false, priceType: "from", price: 45000, weeks: 3, complexity: 2,
    name: L("Pleated Midi Skirt", "دامن پلیسه میدی"), summary: L("Knife pleats from a fitted waistband.", "پلیسه‌های تیز از کمربندی فیت."),
    images: [img("skirt", "#e6ddd1", "Pleated midi skirt", "دامن پلیسه")] }),
  m({ id: "mdl-sculpture-kaftan", slug: "sculpture-kaftan", cat: "cat-experimental", col: null, featured: false, priceType: "from", price: 120000, weeks: 6, complexity: 4,
    name: L("Sculpture Kaftan", "کفتان مجسمه‌ای"), summary: L("A wide architectural kaftan with hand-set folds.", "کفتانی معمارانه و گشاد با چین‌های دست‌دوز."),
    images: [img("kaftan", "#cfc4b6", "Sculpture kaftan", "کفتان")] }),
];

export const portfolio = [
  { id: "prj-garden-wedding", slug: "a-garden-wedding", cat: "cat-bridal", year: 2025, featured: true, styles: ["romantic", "heritage"],
    title: L("A Garden Wedding", "عروسی در باغ"), summary: L("A bridal gown that reused lace from the bride's grandmother.", "لباس عروسی که تور مادربزرگ عروس را دوباره زنده کرد."),
    client: L("Private client", "مشتری خصوصی"),
    story: L("The brief was a single photograph from 1968. We salvaged the original lace, rebuilt it onto silk tulle and designed a new silhouette around it over five fittings.",
      "تنها یک عکس از سال ۱۳۴۷ در دست بود. تور اصلی را نجات دادیم، آن را روی تور ابریشمی بازسازی کردیم و در پنج جلسه پرو، فرمی تازه پیرامونش طراحی کردیم."),
    cover: img("bridal", "#efe9e1", "Garden wedding gown", "لباس عروس باغ"),
    media: [img("sketch", "#ece6dd", "First sketch", "طرح اول", { role: "sketch" }), img("fabric", "#e7e1d8", "Lace study", "مطالعه تور", { role: "sketch" }),
      img("dress", "#ddd5ca", "The original dress", "لباس اصلی", { role: "before" }), img("bridal", "#efe9e1", "The new gown", "لباس جدید", { role: "after" }),
      img("atelier", "#e4ded4", "Lace being re-set", "بازنشانی تور", { role: "process" }), img("bridal", "#ebe4da", "Final fitting", "پرو نهایی", { role: "finished" })] },
  { id: "prj-gala", slug: "opera-gala", cat: "cat-evening", year: 2026, featured: true, styles: ["evening", "minimal"],
    title: L("Opera Gala", "شب اپرا"), summary: L("A black column gown with a hand-draped back.", "لباس شب ستونی مشکی با پشت چین‌دار دست‌دوز."),
    client: L("Private client", "مشتری خصوصی"),
    story: L("Designed for a premiere: quiet from the front, dramatic as she walked away.", "برای یک شب افتتاحیه طراحی شد: آرام از جلو، چشمگیر هنگام دور شدن."),
    cover: img("gown", "#d6ccbf", "Opera gala gown", "لباس شب اپرا"),
    media: [img("sketch", "#e4ddd2", "Back drape sketch", "طرح پشت", { role: "sketch" }), img("fabric", "#d9cfc2", "Toile", "نمونه اولیه", { role: "before" }), img("gown", "#d6ccbf", "Final gown", "لباس نهایی", { role: "after" }), img("gown", "#cfc5b8", "On the night", "در شب مراسم", { role: "finished" })] },
  { id: "prj-groom", slug: "the-grooms-suit", cat: "cat-tailoring", year: 2025, featured: true, styles: ["tailored", "heritage"],
    title: L("The Groom's Suit", "کت و شلوار داماد"), summary: L("A three-piece in ivory wool-silk with a hand-embroidered lining.", "سه‌تکه از پشم-ابریشم شیری با آستر گلدوزی‌شده."),
    client: L("Private client", "مشتری خصوصی"),
    story: L("The lining carries a line of poetry chosen by the couple, embroidered in the workshop over three weeks.", "آستر، بیتی از شعری را که زوج انتخاب کردند در خود دارد؛ سه هفته گلدوزی در کارگاه."),
    cover: img("suit", "#e4ddd2", "Ivory three-piece suit", "کت و شلوار شیری"),
    media: [img("sketch", "#e7e0d5", "Suit sketch", "طرح کت و شلوار", { role: "sketch" }), img("atelier", "#ddd5ca", "Embroidery in progress", "گلدوزی", { role: "process" }), img("suit", "#e4ddd2", "Finished suit", "کت و شلوار نهایی", { role: "finished" })] },
  { id: "prj-reworked-coat", slug: "reworked-coat", cat: "cat-experimental", year: 2026, featured: false, styles: ["avant-garde", "contemporary"],
    title: L("A Coat, Reworked", "پالتویی دوباره"), summary: L("An old military coat cut apart and rebuilt as a sculptural cape.", "پالتویی نظامی که شکافته و به شنلی مجسمه‌ای تبدیل شد."),
    cover: img("coat", "#cfc4b6", "Reworked coat", "پالتوی بازسازی‌شده"),
    media: [img("coat", "#d6cdc1", "Original coat", "پالتوی اصلی", { role: "before" }), img("kaftan", "#cfc4b6", "Rebuilt cape", "شنل نهایی", { role: "after" }), img("sketch", "#e4ddd2", "Pattern study", "مطالعه الگو", { role: "sketch" })] },
  { id: "prj-linen-capsule", slug: "travel-capsule", cat: "cat-casual", year: 2026, featured: false, styles: ["minimal", "contemporary"],
    title: L("A Travel Capsule", "کمد سفر"), summary: L("Seven linen pieces that pack into one bag.", "هفت قطعه کتان که در یک کیف جا می‌شوند."),
    cover: img("shirt", "#e7e0d5", "Linen capsule", "کمد کتان"),
    media: [img("trousers", "#e1d9cd", "Trousers", "شلوار", { role: "finished" }), img("dress", "#e4ddd2", "Dress", "پیراهن", { role: "finished" }), img("shirt", "#e7e0d5", "Shirt", "پیراهن", { role: "finished" })] },
  { id: "prj-mother-of-bride", slug: "mother-of-the-bride", cat: "cat-evening", year: 2025, featured: false, styles: ["romantic", "evening"],
    title: L("Mother of the Bride", "مادر عروس"), summary: L("A coat dress in silk faille with covered buttons.", "پیراهن‌پالتو از ابریشم فای با دکمه‌های روکش‌دار."),
    cover: img("dress", "#d9cfc2", "Coat dress", "پیراهن‌پالتو"),
    media: [img("sketch", "#e4ddd2", "Sketch", "طرح", { role: "sketch" }), img("dress", "#d9cfc2", "Finished", "نهایی", { role: "finished" })] },
];

export const testimonials = [
  { id: "tst-1", author: L("Sara M.", "سارا م."), location: L("Tehran", "تهران"), rating: 5,
    quote: L("I came with a photograph and a feeling. I left with a dress that felt like it had always been mine.", "با یک عکس و یک حس آمدم و با لباسی رفتم که انگار همیشه مال من بوده.") },
  { id: "tst-2", author: L("Daniel K.", "دانیل ک."), location: L("Toronto", "تورنتو"), rating: 5,
    quote: L("Two video fittings and a parcel later, the best-fitting suit I have ever owned.", "دو پرو تصویری و یک بسته پستی بعد، خوش‌فرم‌ترین کت و شلواری که تا به حال داشته‌ام.") },
  { id: "tst-3", author: L("Leila R.", "لیلا ر."), location: L("Dubai", "دبی"), rating: 5,
    quote: L("Every detail was asked about, sketched and shown to me before a single cut was made.", "پیش از اولین برش، درباره هر جزئیات پرسیده شد، طراحی شد و به من نشان داده شد.") },
  { id: "tst-4", author: L("Nima & Ava", "نیما و آوا"), location: L("Isfahan", "اصفهان"), rating: 5,
    quote: L("Our wedding clothes were made side by side, so they belonged together.", "لباس‌های عروسی‌مان کنار هم دوخته شدند تا با هم هماهنگ باشند.") },
];

export const content = {
  home: {
    hero: {
      eyebrow: L("Custom design & tailoring", "طراحی و دوخت سفارشی"),
      title: L("Made for you, by hand.", "برای شما، با دست."),
      subtitle: L("Gowns, bridal, tailoring and one-of-a-kind garments, designed together and cut to your measurements.", "لباس شب، عروس، کت و شلوار و لباس‌های منحصربه‌فرد؛ با هم طراحی و با اندازه‌های شما برش می‌خورند."),
      image: img("gown", "#d6ccbf", "Evening gown in the atelier", "لباس شب در آتلیه"),
      secondaryImage: img("fabric", "#e4ddd2", "Silk fabric", "پارچه ابریشم"),
    },
    intro: {
      eyebrow: L("The atelier", "آتلیه"),
      statement: L("We make clothes the slow way: one client, one pattern, many fittings, until it is right.", "لباس را به روش آهسته می‌دوزیم: یک مشتری، یک الگو، چندین پرو، تا وقتی که درست شود."),
      body: L("Every garment starts as a conversation and a sketch. Nothing is made in advance and nothing is made twice.", "هر لباس با یک گفتگو و یک طرح آغاز می‌شود. هیچ چیز از پیش دوخته نمی‌شود و هیچ چیز دو بار ساخته نمی‌شود."),
    },
    designer: {
      eyebrow: L("The designer", "طراح"),
      title: L("A personal approach to every garment.", "نگاهی شخصی به طراحی هر لباس."),
      body: L("Trained in pattern cutting and couture finishing, the designer founded AM4 to make garments that fit the person as well as the body.", "با تکیه بر دانش الگوسازی و ظرافت در اجرای دوخت، AM4 شکل گرفت تا لباس‌هایی بسازد که هم به تن و هم به شخصیت فرد بنشیند."),
      image: img("portrait", "#ddd5ca", "Portrait of the designer", "تصویر طراح"),
    },
    process: {
      eyebrow: L("How it works", "روند کار"),
      title: L("From first idea to final fitting", "از ایده اول تا پرو نهایی"),
      steps: [
        { title: L("Consultation", "مشاوره"), body: L("We talk through the occasion, your references and your budget, in the atelier or by video.", "درباره مناسبت، نمونه‌ها و بودجه شما در آتلیه یا با تماس تصویری گفتگو می‌کنیم.") },
        { title: L("Design & quotation", "طراحی و پیش‌فاکتور"), body: L("You receive sketches, fabric options and a clear quotation before anything is cut.", "پیش از هر برشی، طرح‌ها، گزینه‌های پارچه و پیش‌فاکتوری روشن دریافت می‌کنید.") },
        { title: L("Measurements & fittings", "اندازه‌گیری و پرو"), body: L("We take over thirty measurements and refine the garment over two to five fittings.", "بیش از سی اندازه گرفته و لباس را در دو تا پنج جلسه پرو اصلاح می‌کنیم.") },
        { title: L("Delivery", "تحویل"), body: L("Collect from the atelier or receive it insured, anywhere in the world.", "از آتلیه تحویل بگیرید یا با بیمه در هر کجای جهان دریافت کنید.") },
      ],
    },
    cta: {
      title: L("Begin with a conversation.", "با یک گفتگو شروع کنید."),
      body: L("Tell us about the occasion. We will take it from there.", "درباره مناسبت بگویید. بقیه‌اش با ما."),
      image: img("sketch", "#e4ddd2", "Design sketch", "طرح"),
    },
  },
  about: {
    hero: {
      eyebrow: L("About the designer", "درباره طراح"),
      title: L("Clothes as a conversation.", "لباس، به مثابه گفتگو."),
      intro: L("The atelier began with one table, one machine and the belief that clothes should be made for someone, not for anyone.", "آتلیه با یک میز، یک چرخ و این باور آغاز شد که لباس باید برای کسی ساخته شود، نه برای هر کسی."),
      image: img("portrait", "#ddd5ca", "The designer at work", "طراح در حال کار"),
    },
    story: {
      title: L("A small workshop with an international client list.", "کارگاهی کوچک با مشتریانی از سراسر جهان."),
      body: [
        L("What started as made-to-measure eveningwear for friends grew into a full atelier for bridal, tailoring and experimental commissions.", "آنچه با دوخت لباس شب سفارشی برای دوستان آغاز شد، به آتلیه‌ای کامل برای لباس عروس، دوخت رسمی و سفارش‌های تجربی تبدیل شد."),
        L("Today the team works with clients in person and across borders, using video consultations and guided measurements.", "امروز تیم ما با مشتریان به‌صورت حضوری و فراتر از مرزها، از طریق مشاوره تصویری و اندازه‌گیری راهنمایی‌شده کار می‌کند."),
      ],
    },
    philosophy: {
      quote: L("A garment is finished when the person wearing it forgets about it.", "لباس زمانی کامل است که پوشنده‌اش آن را فراموش کند."),
      principles: [
        { title: L("Fit before fashion", "تناسب پیش از مد"), body: L("Proportion and comfort decide the design, not the other way around.", "تناسب و راحتی، طراحی را تعیین می‌کنند، نه برعکس.") },
        { title: L("Honest materials", "مواد صادقانه"), body: L("Natural fibres, traceable mills and nothing that will not last.", "الیاف طبیعی، کارخانه‌های قابل ردیابی و هیچ چیز ناپایدار.") },
        { title: L("Made once", "یک بار ساخته می‌شود"), body: L("Every pattern is drafted for one person and kept for their next commission.", "هر الگو برای یک نفر کشیده می‌شود و برای سفارش بعدی‌اش نگه داشته می‌شود.") },
      ],
    },
    experience: [
      { year: "2006", title: L("Trained in pattern cutting and couture finishing", "آموزش الگوسازی و تکمیل دوخت عالی") },
      { year: "2012", title: L("First bridal commissions", "نخستین سفارش‌های لباس عروس") },
      { year: "2018", title: L("Opened the atelier", "افتتاح آتلیه") },
      { year: "2024", title: L("Began working with international clients", "آغاز همکاری با مشتریان بین‌المللی") },
    ],
    workshop: {
      title: L("Where everything is made", "جایی که همه چیز ساخته می‌شود"),
      body: L("Cutting, sewing, embroidery and finishing all happen under one roof, so every garment can be checked at every stage.", "برش، دوخت، گلدوزی و تکمیل همه زیر یک سقف انجام می‌شود تا هر لباس در هر مرحله بررسی شود."),
      images: [img("atelier", "#e4ded4", "Cutting table", "میز برش"), img("fabric", "#ddd5ca", "Fabric library", "کتابخانه پارچه"), img("sketch", "#e7e0d5", "Pattern wall", "دیوار الگوها")],
    },
  },
};
