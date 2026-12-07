# Ortaklık (affiliate) başvuruları — sizin yapmanız gerekenler

## Resmi başvuru sayfaları (2026-12-07 araştırması)
| Sağlayıcı | Başvuru | Not |
|---|---|---|
| Wise | https://wise.com/gb/blog/affiliate-onboarding-guide (Partnerize üzerinden) | Katılınca ortak ekibinden **resmi API anahtarı** istenir → canlı fiyatlar resmi kaynaktan gelir |
| Remitly | https://www.remitly.com/us/en/landing/affiliate-program | Karşılaştırma sitelerini açıkça kabul ediyor; partnerlere API sunuyor |
| WorldRemit | https://www.worldremit.com/en/partners-and-affiliates | İlk transfer başına ödeme; Marketing API var |
| Xe | https://www.xe.com/en-us/business/partnerships/ | Impact üzerinden; ayrıca ücretli Currency Data API |
| WorldFirst | https://www.worldfirst.com/af/affiliate-program/ | Impact; marka kelimesine reklam yasak |

Canlı fiyat verisi şu an Wise'ın herkese açık karşılaştırma servisinden (api.wise.com/v4/comparisons) tarayıcıda çekiliyor. Bu servisin üçüncü taraf ticari kullanımını açıkça düzenleyen bir madde bulunamadı; Wise ortaklığı onaylanınca resmi anahtarla devam edilmeli.


Hesap açma, şifre ve sözleşme onayı sizde. Onay gelince verilen kimliği `data/providers.json` içinde
ilgili sağlayıcının `"aff"` alanına yazın, `teyit` alanını `true` yapın ve `node src/build.js` çalıştırın.
`aff` boş olduğu sürece düğmeler sağlayıcının düz sitesine gider (UTM ekli), yani site şu haliyle de çalışır.

Başvurularda gerekenler: canlı alan adı + yayında site, gizlilik politikası, iletişim sayfası, trafik kaynağı açıklaması
("çok dilli karşılaştırma sitesi, organik SEO trafiği"), şirket/vergi bilgisi ve ödeme hesabı.

| Sıra | Sağlayıcı | Ağ / başvuru yeri | Model (yaklaşık) | Not |
|---|---|---|---|---|
| 1 | Impact.com yayıncı hesabı | impact.com | — | Tek hesapla Remitly, WorldRemit, Xe, Revolut, Instarem başvuruları yapılır |
| 2 | Wise | Partnerize (wise.com/affiliate-program) | Kayıt başına CPA | En yüksek dönüşüm; şeffaf kur |
| 3 | Remitly | Impact | İlk transferde CPA | ABD/AB çıkışlı göçmen güzergâhları |
| 4 | WorldRemit | Impact | İlk transferde CPA | Afrika/Asya güzergâhları |
| 5 | Xe | Impact | İlk transferde CPA | |
| 6 | Revolut | Impact | Hesap açılışı CPA | Ülkeye göre değişir |
| 7 | Instarem | Impact | CPA | Asya |
| 8 | Western Union | CJ Affiliate (ABD) / Awin (AB) | CPA / gelir payı | Ülke bazlı ayrı programlar |
| 9 | MoneyGram | CJ Affiliate | CPA | |
| 10 | Paysend | Awin / Admitad | CPA | |
| 11 | Skrill | Paysafe Affiliate (Income Access) | CPA | |
| 12 | Ria | Doğrudan (iş birliği formu) | Görüşülecek | |
| 13 | Korona Pay | Doğrudan e-posta | Görüşülecek | Türkiye/BAE ↔ Rusya güzergâhları |

Bu tablodaki ağ ve komisyon bilgileri bilinen son durumdur; başvuru sırasında güncel koşulları kontrol edin.
Sağlayıcı kapsamı (`sendFrom`, `receiveExclude`) da yaklaşık tutuldu; onaylanan her ortaklıkta sağlayıcının
güncel ülke listesiyle düzeltilmeli.

## Yasal
- Her sayfanın altında komisyon açıklaması var (affiliate disclosure).
- Yayına almadan önce: gizlilik politikası + çerez bildirimi (AB/KVKK), iletişim sayfası.
- Yaptırımlı güzergâhlarda (ör. → Rusya, İran) sağlayıcı listelenmez; sayfa durumu dürüstçe açıklar.
