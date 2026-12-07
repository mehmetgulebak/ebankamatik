# Yasal durum — ne yapıldı, ne kaldı

Bu not hukuki görüş değildir; yayından önce bir avukata (tercihen fintech / e-ticaret) okutulmalı.

## Örnek alınan siteler
- **Monito** (para transferi karşılaştırma): gelir modeli affiliate; "Advertiser disclosure" etiketi, yazılı sıralama yöntemi (Monito Score). Sağlayıcının sitesine yönlendirir, para almaz.
- **Hesapkurdu** (TR kredi karşılaştırma): ücretsiz, gelir kurumların reklam bütçesinden; "faiz, limit ve onay bankaya aittir, güncel koşulu kurumdan teyit edin" uyarısı.
- Bizim site aynı modeli izliyor: yönlendirme + bilgilendirme, para tutmuyor, hesap açmıyor.

## Sitede uygulananlar (her dilde)
| Kural | Nerede | Uygulama |
|---|---|---|
| "Banka/ödeme kuruluşu değiliz, para tutmayız, tavsiye vermeyiz" | Her güzergâh sayfası (liste üstünde), ana sayfa, alt bilgi, yönlendirme sayfası | `notice` metni, 26 dilde |
| Sıralama ölçütlerini önem sırasıyla açıklama — AB UCPD md. 7(4a), Omnibus 2019/2161 | Liste altı + yasal sayfa | kur türü → ücret → hız; komisyon sıralamaya girmez (kod da böyle sıralıyor) |
| Reklam/ortaklık etiketi — ABD FTC, İngiltere CAP Kodu, TR Ticari Reklam Yönetmeliği | Her "Siteye git" düğmesinin altında | "Ortaklık bağlantısı / Affiliate link" etiketi; bağlantılar `rel="sponsored nofollow"` |
| Kişisel veri — GDPR, UK GDPR, KVKK, LGPD, CCPA | Yasal sayfa §7 | Çerez/izleyici/form yok → çerez onay kutusu gerekmiyor. Analiz aracı eklenirse onay kutusu (CMP) şart olur |
| Künye — Almanya §5 DDG (Impressum), TR 6563 s. Kanun | Yasal sayfa §1 | **Şirket bilgileri eksik** (aşağıda) |
| Yaptırımlar — BM/AB/İngiltere/ABD | Sağlayıcı verisi | Rusya, İran, Suriye, K. Kore, Küba güzergâhlarında sağlayıcı listelenmez; sayfa durumu açıklar |
| Yerel döviz kuralları | Yasal sayfa §5 | TR 6493 (yalnız TCMB lisanslı ödeme kuruluşları), Hindistan LRS limiti, Çin yıllık döviz kotası, Brezilya/Arjantin/Nijerya/Mısır döviz kontrolleri |
| Tam yasal metin | `/xx/legal/` | İngilizce + Türkçe tam metin; diğer 24 dilde ana uyarılar kendi dilinde + İngilizce tam metin |

## Sizden gerekenler
1. `config.json` → `operator`: şirket unvanı, adres, e-posta, ticaret sicil/vergi no. (Almanya'ya yönelik yayında künye zorunlu.)
2. Avukat okuması — özellikle: Türkiye'de lisanssız yabancı ödeme kuruluşunun Türkiye'de yerleşiklere tanıtımı (6493 / TCMB), İngiltere'de FCA "financial promotion" kapsamı.
3. Sağlayıcı ülke kapsamları (`data/providers.json`) her ortaklık onayında sağlayıcının güncel listesiyle teyit.
4. Analiz (Google Analytics vb.) eklenecekse önce çerez onay sistemi kurulmalı.

## Kaynaklar
- Monito: https://www.monito.com/en/how-it-works , https://www.monito.com/en/wiki/monito-score
- AB Omnibus Yönergesi 2019/2161: https://eur-lex.europa.eu/eli/dir/2019/2161/oj/eng
- Ranking açıklama yükümlülüğü özeti (CMS): https://cms.law/en/deu/legal-updates/online-plattformen-muessen-ranking-parameter-offenlegen
- Hesapkurdu: https://www.hesapkurdu.com/hakkimizda
- FCA ödeme hizmeti kapsamı (PERG 15): https://www.fca.org.uk/firms/consider-if-you-provide-payment-services
