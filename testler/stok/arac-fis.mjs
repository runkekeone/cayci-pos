// ARAÇ — satış fişinin görünümü: toz içecek çeşitleri tek satırda (dağılım parantezde), eksi stok satırı yok;
// kayda ise çeşitler ayrı ayrı girer ve stok düşer.
// Çalıştır: node testler/stok/arac-fis.mjs
import { sahteBulut } from "../ortak/sahte-bulut.mjs";
import { denetci } from "../ortak/panel.mjs";
import { arac, stokStore, satirlar, kopya } from "./yardimci.mjs";

const d = denetci("arac-fis");
const store = stokStore();
const ekle = (id, ad, satis = 60, ek = {}) => store.products.push({ id, ad, grup: "Toz İçecekler", altKategori: "Toz", birim: "Adet", satis, alis: 30, stok: 0, aracStok: 0, kritik: "", kdv: 1, barkod: "", gorunur: true, ...ek });
ekle("t1", "Ori Nane Limon Toz İçecek"); ekle("t2", "Ori Kivi Toz İçecek"); ekle("t3", "Ori Portakal Toz İçecek");
ekle("t4", "Kökel Süt Tozu 500 gr", 165, { altKategori: "" });
const b = await sahteBulut({ satirlar: satirlar(store), siparisler: [] });
const S = () => b.deger("babuco:store");
const fis = (kalemler, ...ek) => arac(b.url, ["satis", JSON.stringify({ musteri: "Deneme Kıraathanesi", kalemler, odeme: "nakit", stokKaynak: "arac" }), ...ek]);
const urunSatirlari = (o) => o.stdout.split("\n").filter((s) => /^\| \d+ \|/.test(s));
const TOZ = [{ urun: "Ori Nane Limon", adet: 10 }, { urun: "Süt Tozu", adet: 1 }, { urun: "Ori Kivi", adet: 6 }, { urun: "Ori Portakal", adet: 6 }];
try {
  const once = kopya(S());
  const o = await fis(TOZ);
  d.esit(urunSatirlari(o), ["| 22 | Toz İçecek (10 Nane Limon, 6 Kivi, 6 Portakal) | 60,00 | 1.320,00 |", "| 1 | Kökel Süt Tozu 500 gr | 165,00 | 165,00 |"], "çeşitler tek satırda, dağılım parantezde; süt tozu ayrı kalıyor");
  d.dogru(/\*\*1\.485,00 ₺\*\*/.test(o.stdout), "toplam değişmedi");
  d.dogru(!/eksiye/i.test(o.cikti), "stok eksiye düşse de fişte satırı yok");
  d.esit(S(), once, "prova hiçbir şey yazmadı");

  d.esit(urunSatirlari(await fis([{ urun: "Ori Kivi", adet: 3 }])), ["| 3 | Ori Kivi Toz İçecek | 60,00 | 180,00 |"], "tek çeşitte ürünün tam adı duruyor");
  const farkli = urunSatirlari(await fis([{ urun: "Ori Nane Limon", adet: 2, fiyat: 60 }, { urun: "Ori Kivi", adet: 1, fiyat: 75 }]));
  d.esit(farkli.length, 2, "fiyatı farklı çeşitler birleşmiyor");

  const k = await fis(TOZ, "--kaydet");
  const son = S().sales[S().sales.length - 1];
  d.dogru(k.kod === 0 && /\*\*KAYDEDİLDİ\*\*/.test(k.stdout), "kaydediliyor");
  d.esit(son.items.map((i) => [i.urunId, i.adet]), [["t1", 10], ["t4", 1], ["t2", 6], ["t3", 6]], "kayda çeşitler AYRI giriyor");
  d.esit(S().products.find((p) => p.id === "t1").aracStok, -10, "stok arkada düşmeye devam ediyor");

  const kartAlis = () => S().products.find((p) => p.id === "t1").alis;
  const a = await fis([{ urun: "Ori Nane Limon", adet: 2, alis: 20 }], "--kaydet"), as = S().sales[S().sales.length - 1];
  d.esit([as.items[0].alis, as.maliyet, kartAlis()], [20, 40, 30], "kaleme yazılan alış yalnız o fişin maliyetine giriyor, ürün kartı değişmiyor");
  d.dogru(/geliş bu fişte \*\*20,00\*\* sayıldı \(kartta 30,00\)/.test(a.stdout), "fişte farklı geliş belirtiliyor");
} finally { await b.dur(); }
d.bitir();
