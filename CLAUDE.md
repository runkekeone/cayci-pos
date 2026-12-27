# cayci-pos / babuco — oturum notları

Bu depoda iki uygulama var:

- **Çaycı POS** (React, `src/`) — çay ocağı mobil uygulaması.
- **Toptancı paneli "Özgür Ticaret" / babuco** (vanilla JS, `public/toptanci/`) —
  kullanıcının satışlarını girdiği panel. Sadece telefonda kullanılır; koddaki
  masaüstü düzeni yanıltıcıdır, öncelik her zaman 390 px.

Rol dağılımı ve dosya sahipliği için `TAKIM.md`. **`git add -A` yasak** — sadece
kendi dokunduğun dosyayı stage'le.

## Babuco verisine erişim (rapor, satış girişi)

Kullanıcı sahadayken telefondan oturum açıp konuşarak satış girdiriyor ve rapor
istiyor. Paneli açmaya, tarayıcı otomasyonuna, localStorage aramaya **gerek yok**.
Panelin verisi buluttadır: Supabase `kv` tablosu, anahtar **`babuco:store`**.
(`cayci-pos:data:<userId>` çaycı POS'un verisidir, babuco'nun değil — karıştırma.)

Araç depoda: **`node tools/babuco.cjs <komut>`** (depo kökünden çalıştır)

```
durum                        bulut yedeğinin son hâli, kayıt sayıları
rapor [YYYY-AA-GG]           günlük rapor (Markdown; boş = bugün)
musteri [arama]              müşteri + borç + telefon + özel fiyatları
musteri-ekle <ad> [telefon]  yeni müşteri kartı aç
ekstre <musteri>             müşterinin tüm hareketleri + bakiye seyri
tahsilat-listesi             kim borçlu, en son ne zaman ödedi (riskli üstte)
aylik                        aylık servis günü / ciro / kâr / sahadaki alacak
haftalik [YYYY-AA]           hafta hafta: toplanan · babaya · masraf · cepte kalan (kullanıcının şablonu; ay verilirse sadece o ay, --servis ile servis servis)
urun [arama]                 ürün + satış/alış fiyatı + dükkan/araç stoğu
urun-fiyat <urun> <alis|satis> <fiyat>   ürün kartının fiyatını değiştir (geçmiş fişler değişmez)
urun-ekle <ad> <alis> <satis> [grup]     listede olmayan ürünü aç
ozel-fiyat <musteri> <urun> <fiyat|sil>   (bütün aileye yazar)
siparisler                   çay ocağından gelen siparişler
satis <dosya.json|json>      satış gir
kalem-ekle <belgeNo> <urun> <adet> [fiyat] [--odeme=nakit|pos]   var olan fişe kalem ekle (varsayılan açık hesap)
tahsilat <musteri> <tutar> [not] [--tarih=YYYY-AA-GG] [--duzeltme]   (geçmiş güne yaz; --duzeltme: eksi tutar da olur, kasaya sayılmaz)
gider <tutar> <aciklama> [kategori]
gelir <tutar> <aciklama> [tur]
defter                       kasa defteri: kasada olması gereken nakit + son sayımdan beri hareketler + sayım farkları
kasa-say <tutar> [not] [--saat=22:00]   eldeki nakit sayıldı (ilki defteri başlatır; sonrakiler farkı gösterir)
ev <tutar> <ne> [--hesap=<ad>] [--sayimdan-once]   EV/şahsi harcama: kasadan düşer, işletme gideri DEĞİL
peder <tutar> [not] · kasa-koy <tutar> <ne> · kasa-al <tutar> <ne>   pedere elden verilen / kasaya konan / kasadan alınan
hesap-ekle <ad> <bakiye> · hesap-say <hesap> <bakiye> · para-aktar <kasa|hesap> <kasa|hesap> <tutar>   banka hesapları
odenecek <tutar> <ne> [--vade=] · odendi <ne> [tutar] [--hesap=<ad>] [--is]   ödenecekler listesi; odendi ev harcaması yazar (--is: işletme gideri)
sil-defter <kasa-say|hesap-say|ev|peder|kasa-koy|kasa-al|para-aktar|odenecek> <tutar> [--tarih=]   yanlış defter kaydını geri al
sil-satis <belgeNo>          satışı geri al (stok + borç geri döner)
sil-tahsilat <musteri> <tutar> [--tarih=YYYY-AA-GG]   gelmeyen/yanlış ödemeyi geri al (geri dönen kart çekimi): kayıt silinir, borç geri gelir
iade <musteri> <urun> <adet> [fiyat]   müşteriden mal geri alındı: borçtan düşer, ciro/maliyet eksiye, stok geri (tahsilat DEĞİL)
tahsilat ... --tur=nakit|kart|havale   paranın türü (verilmezse nakit) · gider ... --odeme=nakit|kart|havale
limit [<musteri> <tutar|sil> [--vade=gun|sil]] [--genel-vade=gun]   borç limiti / vade; boşsa liste
sabit-gider [ekle <ad> <tutar> | sil <ad>]   her ay net kârdan düşülen sabit gider
alim <json>                  mal girişi: stok + alış kaydı (+firma, faturaNo, tarih, odeme, odemeTuru, toplam, odenen)
alislar · sil-alim <no>      alış kayıtları / alışı geri al
sayim <json>                 sayılan miktarı stok olarak yaz ({"arac":{..},"dukkan":{..}})
eksi-stok [--sifirla]        eksi stokları listele / 0 yap · aktar <urun> <adet> [--dukkana]
alinacaklar · kritik-oner    alınacaklar listesi / satış hızından kritik seviye önerisi
toplu-zam (--grup=|--urun=|--hepsi) (--yuzde=|--tutar=|--yeni=) [--yuvarla=5] [--ozel]
fiyat-kontrol [--esik=10] · fiyat-gecmisi [urun]
siparis-onayla <kod> · siparis-dagitim <kod> · siparis-teslim <kod> [--odeme=..] · siparis-kapat <kod..>|--eski=GUN
yedekler · yedek-al [dosya] · geri-yukle <tarih|yedek|dosya>   buluttaki günlük yedekler
cari-link <musteri>          müşterinin kişisel cari linki + hazır WhatsApp bağlantısı (müşteriye bir kez verilir)
cari-yayinla [--yeni-sir]    canlı cari sayfayı baştan yayınla / toparla (normalde gerekmez; --yeni-sir bütün linkleri değiştirir)
```

**Bekleyen sipariş uyarısı:** her komuttan sonra stderr'e `[!] BEKLEYEN SIPARIS …` satırı düşebilir — bunu
kullanıcıya **mutlaka ilet** (fişin kendisine karışmaz, ayrı kanaldan gelir).

**Mal alımında ödeme:** `alim`'de `odeme`/`odemeTuru` yazılmazsa peşin·nakit sayılır ve kasadan düşer. Mal
veresiye ya da başkasının parasıyla alındıysa kullanıcıya sor, öyle yaz.

**Kasa defteri (25.12.2026'dan beri):** kasada olması gereken = son sayım + sonraki nakit satış/tahsilat/gelir − nakit
gider − peşin nakit mal − `ev` − `peder` ± diğer. Müşterinin kartla ödediği
hiçbir yere girmez (pederin hesabına geçer); havalesi varsayılan hesaba ("Hesabım") kendiliğinden eklenir. Kurallar:
- `defter` kasayı, hesapları (Hesabım, Eşimin hesabı), toplamı ve ödenecekleri gösterir. ev/peder/gider/kasa-koy/kasa-al `--hesap=<ad>` alır; yazılmazsa nakit.
- Bankadan nakit çekme / yatırma `para-aktar`dır, harcama değil. "Şunu ödeyeceğim" → `odenecek`; ödeyince `odendi`.
- **Ev harcaması `ev` ile yazılır, `gider` ile değil** (market, ev ihtiyacı, sigara, şahsi). `gider` yalnız işin gideri
  (yakıt, servis yemeği, araç) — kârdan düşer. Hangisi olduğu belli değilse sor.
- Pedere elden para verilince `peder` yaz; yazılmazsa kasa olduğundan çok görünür.
- Sayım tutmazsa artık "Kasa farkı" gideri YAZMA: `kasa-say` farkı kendisi gösterir ve sayılan paradan devam eder.
- Sayımdan sonra hatırlanan ama sayımdan **önce** yapılmış harcama `--sayimdan-once` ile yazılır (yoksa ikinci kez düşer).
- Hesap (`<kasa-defteri>` bloğu) panelde ve araçta harfi harfine aynıdır; deneme: `node testler/para/kasa-defteri.mjs`.

**Veritabanı kilitliyse** araç oturum ister: PC'de bir kez `node tools/babuco-kimlik.cjs giris`; bulut
oturumunda ortam değişkeni `BABUCO_EPOSTA` + `BABUCO_SIFRE`. Kurulum: `tools/supabase/KURULUM.md`.

Bağlantı bilgisi `public/toptanci/app.js` içindeki `SB_URL`/`SB_KEY`'den okunur —
araçta ikinci bir kopya tutulmaz. Gerekirse `BABUCO_SB_URL` + `BABUCO_SB_KEY`
ortam değişkenleriyle ezilebilir.

### Kaydetme protokolü
**`--kaydet` verilmedikçe hiçbir şey yazılmaz** — araç sadece özeti basar.
Önce `--kaydet`siz çalıştır, çıkan **fişi olduğu gibi kullanıcıya göster**, **tamam**
dedikten sonra aynı komutu `--kaydet` ile tekrarla. Kullanıcı onaylamadan kaydetme.

**Fiş şablonu zorunlu.** `satis` komutu `--kaydet`siz çalıştığında Markdown bir fiş
basar: adet · ürünün **tam adı** · birim fiyat · satır tutarı, toplam, paranın
kırılımı (nakit / kart / açık / fazlası borca), **bakiyenin ne olacağı** ve kâr+marj.
Fiyatın yanında `⚠` = elle verilen fiyat (listeden farklı), `⭐` = müşterinin özel
fiyatı — kullanıcı yanlış fiyatı buradan yakalıyor. Bu fişi **özetleyip kısaltma**,
araç ne bastıysa onu göster; kullanıcı her müşteride bunu okuyup onaylıyor.
(Eski düz metin özet gerekirse `--duz`.)

**Fişte iki kural (kullanıcı istedi, 24.12.2026):**
- **Eksi stok gösterilmez.** Stok arkada düşmeye devam eder ama fişte ve kullanıcıya yazılan mesajda
  "stok eksiye düşüyor" gibi satır olmaz; kullanıcı ayrıca sormadıkça eksi stoktan söz etme.
- **Toz içecek çeşitleri tek satırda toplanır**, dağılım parantezde yazılır:
  `22 · Toz İçecek (10 Nane Limon, 6 Kivi, 6 Portakal) · 60,00 · 1.320,00`. Araç bunu kendisi yapar; satış
  JSON'una çeşitler yine **ayrı ayrı** girilir (kayıt ve stok çeşit çeşit durur). Fiyatı farklı olan çeşit ayrı satırda kalır.

Satış JSON'u:
```json
{ "musteri": "Güneş kıraathanesi",
  "kalemler": [ {"urun":"Mavizade 200 ml Bardak Su","adet":10},
                {"urun":"Coca-Cola","adet":2,"fiyat":640} ],
  "odeme": {"nakit":1000},
  "not": "", "stokKaynak": "arac" }
```
- `fiyat` yazılmazsa müşterinin **özel fiyatı**, o da yoksa liste fiyatı uygulanır.
- `alis` (isteğe bağlı): o partinin gelişi karttakinden farklıysa kaleme yazılır (`{"urun":"Miston Filiz","adet":7,"fiyat":2000,"alis":1500}`);
  yalnız o fişin kârına girer, ürün kartının alışı değişmez.
- **Fiyat ailesi:** bir müşteride bir ailenin **tek fiyatı** olur (toz içeceklerin hepsi
  75 ise kuşburnu da nane limon da 75; vişne 600 ise şeftali de 600). Aile = aynı
  `altKategori` + aynı liste fiyatı (Beypazarı/Kızılay sade soda gibi farklı fiyatlı
  markalar ayrı kalır). Araç bunu kendisi uygular: fişte bir çeşide fiyat yazılırsa
  kardeşleri de o fiyatı alır, özel fiyat yoksa kardeşin özel fiyatı kullanılır,
  `ozel-fiyat` bütün aileye yazar (`--tek` sadece o ürüne). Fişte "Aynı ailede farklı
  fiyat" ya da "en son X ile satıldı" notu çıkarsa kaydetmeden önce kullanıcıya sor.
- `odeme`: `"nakit"` / `"pos"` / `"acik"` kısayolu ya da `{nakit,pos,acik}`.
  Ödenen tutar satıştan **azsa** kalan açık hesaba, **fazlaysa** fazlası borca
  tahsilat olarak yazılır — panelin davranışının aynısı.
- Ürün/müşteri adı birden çok kayda uyarsa araç hata verip adayları listeler.
  Kendi kafana göre seçme, kullanıcıya sor.

**Aynı müşteriye aynı gün ikinci fiş açmadan önce dur.** Kullanıcı çoğu zaman aynı
teslimatı yeniden anlatıp bir kalem ekletmek ister ("bir de fanta bıraktım"). Önce o
gün o müşteriye kesilmiş fiş var mı bak; varsa yeni satış açma, `kalem-ekle` ile
mevcut belgeye ekle — yoksa bakiye iki katına çıkar.

### Müşteri cari hesap linki (canlı)
Müşteriler **https://runkekeone.github.io/cayci-pos/cari/** adresinden telefon numarasıyla (ya da kişisel
linkleriyle, numara yazmadan) kendi hesaplarını **o anki hâliyle** görür: bıraktığımız ürünler fiş fiş, ödemeler,
kalan bakiye. Sayfa veriyi her açılışta buluttan çeker.

**Yayın kendiliğindendir — her `--kaydet`'ten sonra ayrıca bir şey YAPMA.** Araç store'u her başarıyla yazdığında
(panel de her eşitlemesinde) hesabı değişen müşterinin şifreli kaydını günceller. Artifact yayını, `tools/cari/*.py`
ve `guncelle.sh` artık kullanılmıyor.

- Stderr'de `UYARI: musteri cari sayfasi guncellenemedi` görürsen kayıt tamamdır; sayfa bir sonraki kayıtta
  kendiliğinden toparlanır. Hemen düzeltmek için `cari-yayinla --kaydet`.
- Müşteriye linkini vermek için `cari-link <musteri>`: kişisel linki ve dokununca WhatsApp'ı açan hazır bağlantıyı
  basar (gönder'e kullanıcı basar). Telefonu kartta olmayan müşteri numarayla giremez, yalnız bu linkle girer.
- Müşterinin telefonu değişince / müşteri silinince eski kayıt bir sonraki kayıtta kendiliğinden kalkar.
- Kayda yalnız müşterinin görmesi gerekenler girer (alış, kâr, limit, not girmez); kural `tools/babuco-cari.cjs`
  içindeki `cariHesap`'ta. O dosyadaki ortak blok panelde ve sayfada da aynen durur: değiştirirsen
  `node testler/cari/ortak-blok.mjs --yaz`.
- Kullanıcının kendi bakacağı salt-okunur görünüm (bütün müşteriler + müşterinin gördüğü hesap + link gönder):
  aynı adresin sonuna `#patron` (panelin e-posta + şifresiyle).

### Çakışma
Araç compare-and-swap ile yazar: okuduğundan beri bulut değiştiyse yazmayı reddeder ve
`CAKISMA` der. Onu görürsen körlemesine tekrarlama — yeniden oku, kaydın zaten
girip girmediğine bak, sonra dene. Panel de artık körlemesine üstüne yazmaz: buluttaki
hâlle birleştirip koşullu yazar (iki telefon ve araç birbirinin kaydını silmez).
Her yazmadan önce buluttaki önceki hâl `tools/yedek/` altına kaydedilir (git'e girmez);
ayrıca günün ilk yazmasından önce bulutta `babuco:yedek:<gün>` yedeği alınır (30 gün tutulur).

### Denemeler
`testler/` altındaki denemeler sahte bulutla çalışır, canlı veriye dokunmaz:
`node testler/ortak/duman.mjs`, `node testler/stok/hepsi.mjs`, `node testler/senkron/hepsi.mjs`,
`node testler/para/<ad>.mjs`, `node testler/giris/<ad>.mjs`, `node testler/cari/hepsi.mjs`.

### Bulut oturumunda ağ izni
Anthropic bulut oturumları varsayılan olarak dışarıya çıkamaz. Araç
`Supabase HTTP` / bağlantı hatası veriyorsa ortamın ağ politikası engelliyordur:
claude.ai/code → ortam seçici → ortamı düzenle → **Network access: Custom** →
**Allowed domains**'e Supabase host'unu ekle. Bu ayarı kullanıcı yapar, sen yapamazsın.
