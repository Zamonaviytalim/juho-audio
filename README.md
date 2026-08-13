# Juho va uning hikoyalari — Audio qo‘llanma

Bu loyiha “Juho va uning hikoyalari” kitobidagi 30 ta arabcha hikoyani telefonda, planshetda va kompyuterda qulay tinglash uchun yaratilgan bir sahifali PWA saytdir. Backend, login yoki ma’lumotlar bazasi kerak emas. Tinglash progressi foydalanuvchining o‘z qurilmasida saqlanadi.

## Hozirgi holat

- Muqova va 30 ta dars mundarijasi tayyor.
- Audio player, progress, qidiruv, filter, sevimlilar, uyqu taymeri va PWA ishlashi tayyor.
- Audio fayllar hali repositoryga qo‘shilmagan. Sayt buni ochiq ko‘rsatadi va soxta audio ishlatmaydi.

## Zarur dasturlar

- Node.js 22 yoki yangiroq
- pnpm 11
- Git

pnpm bo‘lmasa, terminalda `corepack enable` buyrug‘ini bir marta bajaring.

## Lokal ishga tushirish

```bash
pnpm install
pnpm dev
```

Terminal ko‘rsatgan lokal manzilni brauzerda oching. Odatda u `http://localhost:5173/` bo‘ladi.

## Audio fayllarni joylash

Audio fayllarni `public/audio/` papkasiga quyidagi tartibda qo‘ying:

```text
public/audio/lesson-01.mp3
public/audio/lesson-02.mp3
...
public/audio/lesson-30.mp3
```

MP3 tavsiya etiladi. M4A, AAC, OGG, WAV va WebM ham aniqlanadi, ammo barcha brauzerlarda bir xil ishlashi uchun MP3 eng ishonchli tanlovdir. Fayllarni qayta kodlash shart emas.

`pnpm dev` va `pnpm build` audio papkani avtomatik tekshiradi hamda mavjud darslarni playerga bog‘laydi. Qo‘lda kod o‘zgartirish kerak emas. Noto‘g‘ri yoki takrorlangan nomlar xavfsizlik uchun avtomatik bog‘lanmaydi.

```bash
pnpm validate:content
```

Bu buyruq 30 ta dars, audio nomi, formati, bo‘sh fayl emasligi va jami hajmni tekshiradi. Audio manzillari [src/data/lessons.ts](src/data/lessons.ts) va avtomatik yaratiladigan `audioAvailability.generated.ts` orqali boshqariladi; keyinchalik CDN manziliga moslashtirish mumkin.

## Muqovani almashtirish

Asl muqova `public/images/cover-original.png` da saqlanadi. Yangi muqova kerak bo‘lsa shu faylni almashtirib, keyin:

```bash
pnpm generate:images
```

Bu optimallashtirilgan WebP, PWA ikonkalari va social preview rasmini qayta yaratadi. Muqova matni qayta terilmaydi.

## Ishlab chiqish va tekshiruv

```bash
pnpm dev
pnpm validate:content
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
pnpm preview
```

E2E test birinchi marta ishlatilganda Playwright Chromium kerak bo‘lishi mumkin: `pnpm exec playwright install chromium`.

## GitHub repository yaratish

1. GitHub’da bo‘sh repository yarating.
2. Lokal papkada remote manzilni ulang.
3. `main` branch’ni GitHub’ga yuboring.
4. Audio fayllar juda katta bo‘lsa, repository limiti va Pages hajmini tekshiring. Git LFS’dagi audio GitHub Pages’da odatdagi statik fayl kabi ishlamasligi mumkin; bunday holatda audio uchun CDN yoki object storage ma’qul.

## GitHub Pages deploy

`.github/workflows/deploy-pages.yml` workflow tayyor. GitHub repository ichida:

1. **Settings → Pages** bo‘limiga kiring.
2. **Build and deployment → Source** uchun **GitHub Actions** ni tanlang.
3. `main` branch’ga push qiling yoki **Actions** bo‘limidan workflow’ni qo‘lda ishga tushiring.

Workflow avval content validation, lint, typecheck, unit test va production build’ni bajaradi. Hammasi muvaffaqiyatli bo‘lgandagina Pages deploy qilinadi. Vite repository nomidan GitHub Pages subpath’ini avtomatik hisoblaydi.

## Custom domain

GitHub **Settings → Pages → Custom domain** oynasida domenni kiriting va DNS provayderingizda GitHub ko‘rsatgan yozuvlarni yarating. Keyin barqaror domen nomini `public/CNAME` fayliga bitta qatorda yozish mumkin. HTTPS majburiy yoqilganini tekshiring.

Kitobdagi QR chop etilgach URL o‘zgarmasligi kerak. Shu sabab final QR yaratishdan oldin GitHub Pages yoki custom domain manzilini yakuniy qiling.

## QR yaratish

Final HTTPS manzil aniq bo‘lgach:

```bash
pnpm generate:qr --url "https://FINAL-SITE-URL/"
```

Natija:

- `public/qr/juho-audio-qr.png`
- `public/qr/juho-audio-qr.svg`

Script localhost va vaqtinchalik manzil uchun QR yaratmaydi. PNG chop uchun yuqori aniqlikda, SVG esa o‘lcham yo‘qotmasdan tayyorlanadi.

## PWA o‘rnatish

- Android/Chrome: saytdagi **O‘rnatish** tugmasini yoki brauzer menyusidagi **Install app** bandini bosing.
- iPhone/Safari: **Share** tugmasini bosing, so‘ng **Add to Home Screen** ni tanlang.
- Kompyuter/Chrome yoki Edge: manzil satridagi o‘rnatish belgisidan foydalaning.

App shell, muqova, shriftlar va mundarija offline ochiladi. Katta audio fayllar ataylab install cache’iga kiritilmaydi; cache qilinmagan audioni tinglash uchun internet kerak.

## Audio faylni yangilash

Kerakli `lesson-XX.*` faylini yangisiga almashtiring, `pnpm validate:content` va `pnpm build` ni bajaring, keyin `main` branch’ga push qiling. Browser eski sahifani ochib turgan bo‘lsa, sayt yangi versiya tayyorligini xabar qiladi.

## Muammolarni hal qilish

- **Play tugmasi faol emas:** audio fayl yo‘q, bo‘sh yoki nomi `lesson-01.mp3` formatiga mos emas. `pnpm validate:content` ni ishlating.
- **GitHub Pages’da rasm/audio ochilmaydi:** build GitHub Actions orqali qilinganini va Pages manbasi GitHub Actions ekanini tekshiring.
- **iPhone’da o‘rnatish oynasi chiqmaydi:** iOS native install prompt bermaydi; Safari Share menyusidagi **Add to Home Screen** dan foydalaning.
- **Audio offline ishlamaydi:** audio kolleksiyasi ataylab avtomatik cache qilinmaydi. Bu storage va install hajmini nazorat qiladi.
- **Progress ko‘rinmaydi:** private browsing yoki browser storage tozalangan bo‘lishi mumkin. Progress faqat joriy qurilmada saqlanadi.
- **QR ochilmaydi:** final URL HTTPS ekanini va deploy tugaganini telefon kamerasi bilan tekshiring.

## Browser cheklovlari

Media Session va native PWA install prompt barcha brauzerlarda bir xil emas. Asosiy HTML audio player ularsiz ham ishlaydi. Ochiq web audio faylini texnik jihatdan mutlaq yuklab bo‘lmaydigan qilishning ishonchli usuli yo‘q; sayt alohida download havolasi bermaydi va qulay tinglash tajribasiga e’tibor beradi.

