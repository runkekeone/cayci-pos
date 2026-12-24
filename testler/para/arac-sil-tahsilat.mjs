// ARAÇ — sil-tahsilat: geri dönen/yanlış ödeme silinir, borç geri gelir; belirsizse hiçbir şey silmez.
// Çalıştır: node testler/para/arac-sil-tahsilat.mjs
import { sahteBulut } from "../ortak/sahte-bulut.mjs";
import { denetci } from "../ortak/panel.mjs";
import { arac, stokStore, satirlar, kopya } from "../stok/yardimci.mjs";

const d = denetci("para/arac-sil-tahsilat");
const store = stokStore(), c = store.customers.find((x) => x.ad === "Deneme Kıraathanesi");
const simdi = new Date().toISOString();
const ode = (id, tutar, tarih = simdi) => store.payments.push({ id, musteriId: c.id, tutar, odemeTuru: "kart", not: "", tarih });
ode("p1", 3640); ode("p2", 500); ode("p3", 500); ode("p4", 700, "2026-01-05T12:00:00.000Z");
const b = await sahteBulut({ satirlar: satirlar(store), siparisler: [] });
const S = () => b.deger("babuco:store"), idler = () => S().payments.map((p) => p.id).filter((x) => /^p[1-4]$/.test(x));
const sil = (...ek) => arac(b.url, ["sil-tahsilat", "Deneme Kıraathanesi", ...ek]);
try {
  const once = kopya(S());
  const o = await sil("3640");
  d.dogru(o.kod === 0 && /SILINECEK TAHSILAT.*3\.640,00.*Kart/.test(o.stdout), "prova silinecek kaydı gösteriyor");
  d.esit(S(), once, "prova hiçbir şey yazmadı");
  d.dogru((await sil("500", "--kaydet")).kod !== 0, "aynı gün aynı tutarda iki ödeme varsa reddediyor");
  d.dogru((await sil("700", "--kaydet")).kod !== 0, "başka günün ödemesini kendiliğinden bulmuyor");
  d.esit(idler(), ["p1", "p2", "p3", "p4"], "reddedilince hiçbir ödeme silinmedi");
  d.esit((await sil("3640", "--kaydet")).kod, 0, "kaydediliyor");
  d.esit(idler(), ["p2", "p3", "p4"], "yalnız o ödeme silindi");
  d.esit((await sil("700", "--tarih=2026-01-05", "--kaydet")).kod, 0, "tarih verilince geçmiş gün siliniyor");
  d.esit(S().sales, once.sales, "satışlara dokunulmadı");
} finally { await b.dur(); }
d.bitir();
