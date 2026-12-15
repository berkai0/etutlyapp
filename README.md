# Etütly – Giriş, kayıt ve veli onayı akışı

Mockup’a göre Expo / React Native giriş ekranı + Supabase bağlantısı. Bu paket tam proje değil; yeni bir Expo projesinin üstüne kopyalanır.

## Kurulum (5 dk)

```bash
npx create-expo-app@latest etutly-app --template blank-typescript
cd etutly-app
npx expo install expo-linear-gradient expo-web-browser expo-linking expo-status-bar expo-font expo-camera react-native-svg \
  @expo/vector-icons react-native-safe-area-context @react-native-async-storage/async-storage \
  react-native-url-polyfill @expo-google-fonts/nunito
npm i @supabase/supabase-js react-native-qrcode-svg
```

1. Bu depoyu klonla (`npm install`). Navigasyon **Expo Router**’dır: giriş noktası `expo-router/entry`, rotalar `src/app/` altındadır.
2. `.env.example` → `.env` yap, ÖĞRENCİ uygulamasının Supabase URL ve anon anahtarını yaz.
3. `app.json` içinde `expo` altına `"scheme": "etutly"` ve `"orientation": "portrait"` ekle (Google girişi ve dikey ekran için).
4. `npx expo start` → telefonda Expo Go ile aç.

## Supabase ayarları

- Authentication → Providers → **Google** açık olmalı.
- Authentication → URL Configuration → Redirect URLs: `etutly://auth/callback` ve geliştirme için `exp://**`
- Test kullanıcısı: Authentication → Users → Add user (Auto Confirm açık).

## Ne beklemeli (test listesi)

| Deneme | Beklenen |
|---|---|
| Boş / hatalı e-posta | "Geçerli bir e-posta adresi yaz." |
| Yanlış şifre | "E-posta veya şifre hatalı…" |
| Doğru giriş, yeni kullanıcı | "Giriş başarılı", Yönlendirme: **onboarding** (rolü yok) |
| Şifremi unuttum (e-posta yazılıyken) | Yeşil bilgi kutusu; 60 sn içinde tekrar basınca "az önce gönderildi" |
| Google ile devam et | Tarayıcı açılır, dönünce giriş yapılır |
| Uçak modu | "Sunucuya ulaşılamadı…" |
| Hesap `suspended` yapılırsa | "Hesabın askıya alındı…" ve oturum kapanır |

Ekran tek ekrana sığar, kaydırma yoktur: karakter alanı ekran boyuna göre esner, klavye açılınca karakterler gizlenir. Yalnızca çok küçük ekranda (ör. iPhone SE) içerik sığmazsa kaydırma açılır.

Ekranlar router’dan bağımsızdır (callback prop’ları alır); `src/app/` içindeki ince rota dosyaları bunları `useAuth()` ile bağlar.

## Akış

```
login ⇄ signup → onboarding (rol + doğum tarihi)
  öğrenci <18 → consent_pending (QR + kod, 5 sn’de bir durum sorgusu) → /student
  veli        → parent_link (QR okut / kod gir) → parent_approve → /parent
  öğretmen 18+→ /teacher
  öğrenci 18+ → /student
```

Hedefi `src/lib/postLogin.ts` hesaplar. Birden çok etkin rolü olan hesapta öncelik `student > parent > teacher`’dır (`src/lib/destinations.ts`, `ROLE_PRIORITY`).

## Rotalar (Expo Router)

```
src/app/
  _layout.tsx          kök: yazı tipi, AuthProvider, Stack.Protected korumaları
  index.tsx            yönlendirici: duruma göre doğru rotaya gider
  +not-found.tsx       eşleşmeyen/korumalı adres → index
  (auth)/login, signup           yalnızca oturumsuz
  reset-password                 şifre yenileme sürerken
  onboarding, consent, parent-link, parent-approve   hesap kurulumu aşamaları
  student/, parent/, teacher/    rol bazlı ana alanlar (her biri kendi _layout’u ile)
  auth/callback, auth/reset      herkese açık: e-posta doğrulama / Google dönüşü / şifre yenileme bağlantıları
```

Erişim, kökteki `Stack.Protected` korumalarıyla tek yerde tanımlıdır (durum: `AuthProvider.status`). Bu yalnızca istemci yönlendirmesidir; veri erişimini RLS ve RPC kuralları belirler. Yeni bir rol ekranı eklerken: `destinations.ts`’e hedefi ekle, `postLogin.ts`’te çöz, kökte bir `Stack.Protected` + klasör aç. Sunucuda şu RPC’ler olmalı: `complete_onboarding`, `issue_parent_invite`, `redeem_parent_invite`.
Veli hedefi için RLS’in veliye `consent_records` (bağlı öğrenciler) ve `parent_student_links` satırlarını göstermesi gerekir.

Ek test senaryoları:

| Deneme | Beklenen |
|---|---|
| Kayıt: 7 karakterli şifre | "en az 8 karakter" |
| Kayıt, e-posta doğrulaması açık | "E-postanı doğrula" ekranı; bağlantıya dokununca uygulama açılır ve onboarding’e düşer |
| Onboarding: 2018 doğumlu | "10 yaşından küçükler…" |
| Onboarding: 2012 doğumlu öğrenci | Veli kodu (QR) ekranı |
| Veli: geçersiz kod | "Kod geçersiz ya da süresi dolmuş…" |
| Veli onaylayınca | Öğrenci ekranı kendiliğinden `/student`’a geçer |
| Onboarding: öğretmen seç, 2010 doğumlu | "Öğretmen hesabı için 18 yaşında…" |
| Onboarding: öğretmen seç, 1990 doğumlu | `/teacher` ana alanı |
| Öğretmen oturumu açıkken uygulamayı yeniden aç | Doğrudan `/teacher` |

QR tarama gerçek cihaz/Expo Go gerektirir (webde yalnızca kod girişi vardır).

## Birim testi (isteğe bağlı)

```bash
for t in tests/*.test.mjs; do node --experimental-strip-types --disable-warning=ExperimentalWarning $t; done
```

## Dosyalar

- `src/app/` – Expo Router rotaları (yukarıya bak) · `src/providers/AuthProvider.tsx` – oturum + hedef durumu (`useAuth`)
- `src/lib/destinations.ts` – rol önceliği, hedef türleri, hedef → rota eşlemesi (saf, testli)
- `src/screens/auth/SignUpScreen.tsx`, `OnboardingScreen.tsx` – kayıt; rol (öğrenci/veli/öğretmen) + doğum tarihi
- `src/screens/family/` – `StudentConsentScreen` (öğrenci kodu), `ParentLinkScreen` (veli bağlanır), `ParentApproveScreen` (veli onayı)
- `src/components/ui.tsx` – ortak ekran kabuğu ve bileşenler
- `src/lib/familyApi.ts` – Supabase çağrıları (ekranlara `api` prop’uyla sahtesi verilebilir)
- `src/lib/ageRules.ts`, `inviteCode.ts`, `familyErrors.ts`, `authUrl.ts` – saf kurallar / derin bağlantı
- `src/screens/auth/LoginScreen.tsx` – ekran
- `src/lib/postLogin.ts` – hesap durumu / rol / veli onayı kontrolü ve yönlendirme
- `src/lib/googleSignIn.ts` – Google OAuth (PKCE + implicit)
- `src/lib/authErrors.ts` – Türkçe hata mesajları (saf, test edilebilir)
- `src/lib/supabase.ts` – istemci (AsyncStorage oturumu, PKCE)
- `src/theme/colors.ts` – renkler ve yazı tipi adları
- `assets/auth/` – `login-bg.webp` (arka plan), `login-hero.webp` (karakterler), `cap.png` (şapka), `google-g.png` (resmi Google logosu)
