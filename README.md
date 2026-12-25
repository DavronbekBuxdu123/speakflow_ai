# SpeakFlow AI

Bepul, yengil, **ovozli birinchi (voice-first)** shaxsiy AI til ustozi — **ingliz (`en-US`)** va **rus (`ru-RU`)** tillarini tabiiy jonli suhbat orqali mashq qilish uchun. Interfeys, grammatik tushuntirishlar va yakuniy tahlillar **o'zbek tilida**.

## Imkoniyatlar

- **Ovozli dvigatel (Web Speech API)**
  - `SpeechRecognition` / `webkitSpeechRecognition` (`en-US`, `ru-RU`), `continuous` va `interimResults`.
  - `SpeechSynthesis` + `voiceschanged` + Natural/Neural/Online ovozlarni aqlli saralash.
  - Ovoz tanlash, jins afzalligi, tezlik, balandlik va **jimlik chegarasi** (0.8–3.5 s).
  - Echo-himoya (AI gapirayotganda mikrofon o'chadi + 420 ms sovish pauzasi), gapni bo'lib yuborish (chunking), takroriy yuborishni bloklash, interrupsiyani qo'llab-quvvatlash.
  - Yozma kiritish zaxirasi (typed fallback).
- **AI til ustozi (bepul provayderlar bilan)**
  - **Groq**, **Google Gemini AI Studio**, **OpenRouter** va **Custom OpenAI-API (Ollama / LM Studio)** uchun yagona `LLMProviderAdapter` interfeysi.
  - Streaming SSE javoblar (`/api/chat`).
  - A1–C1 CEFR darajasiga moslashish, 8 ta roleplay rejimi (`Erkin suhbat`, `IT mijoz uchrashuvi`, `Ish suhbati`, `Kundalik hayot`, `Sayohat`, `Restoran`, `Do'stlar bilan`, `IELTS Speaking` — ingliz tili uchun).
  - Suhbat yakunida strukturali tahlil (`/api/feedback`): real xatolar, tabiiy muqobillar, lug'at va keyingi maqsadlar. **Faqat transkript asosida tahlil qilinadi — soxta talaffuz ballari chiqarilmaydi.**
- **Mahalliy saqlash va xavfsizlik**
  - Suhbatlar tarixi, shaxsiy lug'at, kunlik seriya va til bo'yicha alohida sozlamalar brauzerning **IndexedDB** bazasida saqlanadi (keyinchalik PostgreSQL ga ulash uchun `StorageAdapter` tayyor).
  - API kalitlar faqat serverdagi `.env.local` faylida saqlanadi, frontendga uzatilmaydi.
  - Payload hajmi limiti (48 KB), bounding history, IP bo'yicha rate limit, timeout va prompt-injection himoyasi.

## Tez boshlash

```bash
npm install
cp .env.example .env.local
```

`.env.local` fayliga quyidagi **bepul** provayderlardan kamida bittasining kalitini kiriting (kredit karta shart emas):

1. **Groq (tavsiya etilgan, juda tez):** [console.groq.com/keys](https://console.groq.com/keys) → `GROQ_API_KEY=...`
   - Bepul rejada `RPM/RPD/TPM` limitlari mavjud (hozirgi kvotangizni `console.groq.com/settings/limits` da tekshiring).
2. **Google Gemini AI Studio:** [aistudio.google.com/apikey](https://aistudio.google.com/apikey) → `GEMINI_API_KEY=...`
   - *Eslatma:* Gemini bepul rejasi promptlarni modelni yaxshilash uchun ishlatishi mumkin.
3. **OpenRouter:** [openrouter.ai/keys](https://openrouter.ai/keys) → `OPENROUTER_API_KEY=...`
   - Bepul `openrouter/free` router (kreditsiz hisoblarda kunlik limit mavjud).
4. **Lokal Ollama / LM Studio:**
   ```env
   CUSTOM_LLM_BASE_URL=http://localhost:11434/v1
   CUSTOM_LLM_MODEL=llama3.2
   ```

Serverni ishga tushirish:

```bash
npm run dev
```

Brauzerda oching: `http://localhost:3000` (ovozli imkoniyatlar uchun **Google Chrome** yoki **Microsoft Edge** tavsiya etiladi).

## Tekshirish buyruqlari

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Maxfiylik va cheklovlar

- Brauzer `SpeechRecognition` (STT) Google Chrome / Microsoft Edge da masofaviy xizmatga va internetga tayanadi. SpeakFlow AI audio yozib olmaydi va serverga audio yubormaydi.
- Bepul bulutli LLM provayderlar cheksiz emas; limitga (`429`) yetilganda ilova tushunarli o'zbekcha xabar ko'rsatadi.
- Talaffuz aniqligi (pronunciation accuracy) audio tahlilsiz aniqlanmaydi va ilova hech qachon soxta ball ko'rsatmaydi.
