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

1. Bu zip’teki **`src/`**, **`assets/`** klasörlerini ve **`App.tsx`** dosyasını projeye kopyala (App.tsx’i değiştir).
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

`App.tsx` yalnızca test iskeletidir; gerçek router’a geçince ekranların callback prop’larını (`onAuthenticated`, `onDone`, `onApproved`, `onLinked`…) bağla.

## Akış

```
login ⇄ signup → onboarding (rol + doğum tarihi)
  öğrenci <18 → consent_pending (QR + kod, 5 sn’de bir durum sorgusu) → home
  veli        → parent_link (QR okut / kod gir) → parent_approve → home
  öğrenci 18+ → home
```

Hedefi `src/lib/postLogin.ts` hesaplar. Sunucuda şu RPC’ler olmalı: `complete_onboarding`, `issue_parent_invite`, `redeem_parent_invite`.
Veli hedefi için RLS’in veliye `consent_records` (bağlı öğrenciler) ve `parent_student_links` satırlarını göstermesi gerekir.

Ek test senaryoları:

| Deneme | Beklenen |
|---|---|
| Kayıt: 7 karakterli şifre | "en az 8 karakter" |
| Kayıt, e-posta doğrulaması açık | "E-postanı doğrula" ekranı; bağlantıya dokununca uygulama açılır ve onboarding’e düşer |
| Onboarding: 2018 doğumlu | "10 yaşından küçükler…" |
| Onboarding: 2012 doğumlu öğrenci | Veli kodu (QR) ekranı |
| Veli: geçersiz kod | "Kod geçersiz ya da süresi dolmuş…" |
| Veli onaylayınca | Öğrenci ekranı kendiliğinden "home"a geçer |

QR tarama gerçek cihaz/Expo Go gerektirir (webde yalnızca kod girişi vardır).

## Birim testi (isteğe bağlı)

```bash
for t in tests/*.test.mjs; do node --experimental-strip-types --disable-warning=ExperimentalWarning $t; done
```

## Dosyalar

- `src/screens/auth/SignUpScreen.tsx`, `OnboardingScreen.tsx` – kayıt; rol + doğum tarihi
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
