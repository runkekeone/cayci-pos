# TAKIM — 3 oturum koordinasyonu

**Bu dosyayı her oturum İŞ BAŞLAMADAN okur.** Kanal = bu dosya + git. Oturumlar birbiriyle doğrudan konuşamaz; koordinasyon buradan + insan üzerinden.

Projeler: **cayci-pos** (çay ocağı POS, React) + **babuco-app** (toptancı paneli, vanilla JS). Canlı babuco = `cayci-pos/public/toptanci/`.

---

## Roller

### 🧠 CODER (puan-sistemi oturumu)
Tüm mantık, veri, entegrasyon. Sahip olduğu dosyalar:
- cayci-pos: `src/store.tsx`, `src/types.ts`, `src/auth.ts`, `src/lib/**`, `src/App.tsx`, `src/screens/*.tsx` (mantık/JSX), `src/seed.ts`, `src/defaults.ts`
- babuco: `www/app.js` (mantık), Supabase entegrasyonu
- Özellik, bug, fonksiyon, bulut/senkron, sipariş kanalı, puan sistemi mantığı
- **babuco dağıtımı da coder'da:** babuco değişince `babuco-app/www` + `cayci-pos/public/toptanci`'yi güncelle + cayci-pos push et.

### 🎨 DESIGNER (babuco-mobil/APK oturumu)
Sadece görsel + mobil + paketleme. Sahip olduğu:
- cayci-pos: `src/index.css`
- babuco: `www/styles.css`, `www/index.html` (yalnız markup/düzen — app.js mantığına DOKUNMA)
- babuco APK paketleme: `babuco-app/android/**`, `capacitor.config.json` (görsel/viewport)
- **JSX mantığı değiştirme.** Ekran yapısı değişmeli ise → "İSTEKLER"e yaz, coder yapar. Sadece className/stil dokun.

### 🔍 MODERATÖR (Claude — bu oturum)
Kod YAZMAZ. İnceler + doğrular:
- Diğer ikisinin commit/diff'ini oku, `npm run build` + `npx tsc -b` koş, deploy'u doğrula
- Kırık/çakışma bulursa "DURUM"a yaz + insana söyle
- TAKIM.md durumunu güncel tutar
- Sadece TAKIM.md'yi düzenler; kod/CSS dosyalarına dokunmaz.

---

## KURALLAR (çakışmayı bunlar önler)
1. **Kendi dosyalarında kal.** Başkasının dosyasına dokunma.
2. **`git add -A` YASAK** — başkasının yarım işini toplar. Sadece kendi dosyanı stage'le: `git add <dosya>`.
3. **Küçük + sık commit.** Birikince çakışma büyür.
4. Sınır aşan değişiklik lazımsa → "İSTEKLER"e yaz, sahibi yapsın.
5. **babuco dağıtımı:** tablet `cayci-pos/public/toptanci/`'yi yükler (babuco-app/www DEĞİL). babuco değişince İKİSİNİ de güncelle + cayci-pos push et. **Bunu coder yapar** (designer app.js'e dokunmaz, styles/html değişince coder'a haber ver).
6. Mimari (Ekim 2026'da değişti): toptancı paneli artık **çevrimdışı çalışır** — kayıtlar telefonda bekler, bağlantı gelince buluttaki hâlle birleştirilip koşullu yazılır (körlemesine üstüne yazma yok). Eski kural ("tümü-buluttan, offline-first geri getirme") bu birleştirme olmadığı için konmuştu; artık geçerli değil. Buluta doğrudan `upsert` ile `babuco:store` yazan kod EKLEME — `saveStore()` / `esitle()` yolunu kullan.

---

## DURUM (2026-07-21)
Bitti: bulut senkron (kv), internet kapısı (iki app), sipariş kanalı (siparisler tablosu, çift yönlü), babuco otomatik güncelleme (server.url → /toptanci/), alt menüden Satış kaldırıldı.
Supabase: proje `zchubpqbvbhcuxclirur`, tablolar `kv` + `siparisler` kurulu.

## AKTİF GÖREVLER

### 🎨 DESIGNER — babuco toptancı panelini mobil-uyumlu yap
Sorun: panel masaüstü web arayüzü olarak tasarlandı (sabit sidebar + geniş tablolar). Mobilde/tablette temiz çalışmıyor. Hedef: dokunmatik-uygun, taşmasız, temiz mobil arayüz. Masaüstü görünümü BOZMA (@media ile ayır).
Dosyalar (designer): `babuco-app/www/styles.css`, `www/index.html` (viewport/markup). **`www/app.js`'e DOKUNMA.**
Yapılacaklar:
1. **Sidebar → mobilde çekmece.** ≤768px: sidebar gizli, `#hamburger` ile soldan açılan drawer + arka örtü. Masaüstünde eski sabit sidebar kalsın.
2. **`.content` tam genişlik, yatay taşma YOK.** Geniş `table`'lar `overflow-x:auto` sarmalayıcıda kaysın; çok dar ekranda kart/stack tercih.
3. **Dokunma hedefi ≥44px** (buton, menü, form satırları).
4. **Topbar mobilde sadeleşsin** (arama kutusu + firma etiketi sığmıyorsa gizle/küçült).
5. Form/modal tam genişlik; input `font-size:16px` (iOS zoom önle).
6. viewport meta var; gerekiyorsa `viewport-fit=cover` + safe-area padding.
SINIR: Çekmece aç/kapa JS gerektirir (`#hamburger` davranışı `app.js`/initTopbar'da). Salt-CSS (class-toggle) ile olmuyorsa → İSTEKLER'e "hamburger drawer toggle" yaz, CODER ekler.
DAĞITIM: styles.css/index.html değişince **CODER** `cayci-pos/public/toptanci`'ye kopyalayıp push eder (tablet oradan yükler). Designer bitince coder'a haber versin.
DOĞRULAMA: Moderatör 390px playwright ile taşma/görünüm kontrol eder.

## İSTEKLER (sınır aşan işler — sahibi alır)
- **PORT GEREKİYOR — Kasa Defteri eklendi (`cayci-pos/public/toptanci/app.js` + `stil-para.css` + `tools/babuco.cjs`).** Kullanıcı isteği: elde olması gereken nakdi sayımdan başlayıp izlemek, ev harcamalarını işten ayrı yazmak. Yeni dizi `store.kasaDefteri` (`sayim|bakiye|ev|peder|giris|cikis|aktar|odenecek`) ve `store.hesaplar` (banka hesapları); hesap `<kasa-defteri>` bloğunda (panel ve araçta harfi harfine aynı), ekran `#/kasa-defteri`, menüde "Raporlar ve Giderler", Anasayfada kart. Ev harcaması `expenses`'a girmez, kârı değiştirmez. **`babuco-app/www`'ye aynı değişiklik işlenmeli** (KURAL 5).
- **PORT GEREKİYOR — Müşteri kartına "Hesap Özeti Çıkar" eklendi (sadece `cayci-pos/public/toptanci/app.js`'te).** Kullanıcı isteğiyle canlı aynada yapıldı: müşteriye "şu tarihten beri ne aldın, ne ödedin, ne kaldı" belgesi gönderme ihtiyacı (irsaliye tek satışı gösteriyor, dönem özeti yoktu). Eklenenler: `ekstreHareketler()` (satış+tahsilat kronolojik, yürüyen bakiyeli), `ekstreKalemOzet()`, `ekstreSatirlari()`, `ekstreGorsel()`, `ekstreMetni()`, `ekstrePaylas()` (irsaliyedeki AndroidWa → Capacitor Share → Web Share → modal zinciri birebir), `ekstreModal()` (önizleme + dönem seçimi); `ziyaretKarti`'na `data-zkekstre` butonu + wire; **ayrıca Müşteri Detay sayfasının (`renderMusteriDetay`/`mountMusteriDetay`) başlık aksiyonlarına `act: "ekstre"` butonu** — kullanıcı özeti çoğunlukla oradan çıkarıyor, rota kartından değil. **`irsaliyeGorsel()` refactor edildi:** canvas çizim kısmı `fisCanvasCiz(rows)` diye ayrıldı, irsaliye ve hesap özeti aynı renderer'ı kullanıyor — görünüm tek yerden değişiyor. Dönem modları: `sifir` (bakiyenin en son 0'a indiği an; varsayılan), `gun90`, `tumu`. Tahsilat notları müşteriye gösterilmiyor (iç kayıt), sadece "iade" içerenler yazılıyor. **`babuco-app/www/app.js`'e AYNI değişiklik işlenmeli** (KURAL 5).
- **PORT GEREKİYOR — Ürünsel Rapor'a "Excel'e Aktar" eklendi (sadece `cayci-pos/public/toptanci/app.js`'te).** Kullanıcı isteğiyle canlı aynada (`public/toptanci/app.js`) yapıldı: `renderRaporUrunsel`'e "⇩ Excel'e Aktar" + "🖨 Yazdır" butonu, yeni `exportUrunselRapor()` fonksiyonu (tarih aralığı dosya adında, TOPLAM satırı dahil, Türkçe Excel için virgüllü ondalık — yeni `csvTutar` formatter'ı), `mountReport`'ta `urunselCsv` bağlantısı. Playwright ile doğrulandı (dolu rapor, boş rapor uyarısı, `navigator.share` reddedince mobil kopyala-modalı). **`babuco-app/www/app.js`'e AYNI değişiklik işlenmeli**, yoksa babuco'dan sonraki dağıtımda bu özellik kaybolur (KURAL 5).
- **(ÇÖZÜLDÜ — `finalizeSale` fazla ödemeyi borca tahsilat olarak yazıyor; aşağıdaki kayıt tarihçe için duruyor)** ~~BUG — parçalı ödemede satış tutarını aşan nakit/pos borçtan düşmüyor.~~ Rota/saha satışta "parçalı" ödeme tipiyle (`finalizeSale`, type==="parcali") kasiyer nakit tutarını satış toplamından FAZLA girerse (ör. 600 ₺'lik satışa 3.000 ₺ nakit girilmesi — 2.400'ü müşterinin eski borcuna karşılık), `odeme.acik` hesaplaması `rest = toplam - n - p` negatif çıktığı için hiç tetiklenmiyor ve fazlalık (2.400 ₺) için `store.payments`'a hiçbir kayıt düşülmüyor. Sonuç: `customerBorc()` (gerçek bakiye) bu tahsilatı hiç görmüyor, müşteri hâlâ eski borcuyla görünüyor. Buna rağmen fiş (`saleIrsaliyeMetni`/`saleFisRows`, app.js ~3115-3220) "Peşin Ödeme: -3.000,00" yazıp müşteriye borcu azalmış gibi gösteriyor — ekrandaki KALAN BAKİYE ile fişte görünen değer birbirini tutmuyor çünkü `b.kalan` bağımsız olarak `customerBorc()`'tan geliyor, fişteki diğer satırlardan (onceki+T-pesin-tah-iade) hesaplanmıyor. Canlıda gerçek örnek: Hikmet Bey (ÖZGÜR TİCARET, Belge 2026-000150) — kullanıcı manuel "Ödeme Al" ile telafi etti ama kaynak bug hâlâ duruyor.
  Düzeltme önerisi: (a) parçalı ödemede nakit+pos toplamı satış tutarını aşarsa fazlalığı otomatik `store.payments`'a "Fazla nakit → borca sayıldı" notuyla ekle (müşteri seçiliyse), aşan tutar varsa müşteri seçili değilse kullanıcıyı uyar/engelle; (b) `bakiyeHesap()`'te `kalan`'ı `customerBorc()`'tan bağımsız çekmek yerine fişte gösterilen formülle (`onceki + T - pesin - tah - iade`) tutarlı hâle getir ki iki değer hiçbir zaman ayrışmasın.
- **babuco ürün kaydına opsiyonel "birim fiyatı / içerik notu" alanı** — Toptancı (kullanıcı) kolilerini tek fiyattan (koli bazlı) satıyor ama müşteriye (çay ocağına) bilgi amaçlı "koli içi kaç adet, adet başı ne kadar" göstermek istiyor. Şu an babuco'da ürünün tek fiyatı var (`satis`), bunu ürün adının içine yazmak çirkin duruyor ve kullanıcı istemiyor (bkz. cayci-pos oturumu sohbeti). İstenen: ürün kaydına opsiyonel bir alan (ör. `birimNot` / "İçerik / Birim Fiyatı Notu") eklensin, satış fişinde/irsaliyede ilgili satırın altında küçük bir bilgi notu olarak basılsın (fiyat hesaplamasını etkilemesin, salt gösterim). CSV içe aktarmaya da (`importProducts`) bu alan için bir kolon eklenirse iyi olur (toplu ürün yüklerken kullanışlı).
