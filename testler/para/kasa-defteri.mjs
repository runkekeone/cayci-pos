// KASA DEFTERİ: son sayım + sonraki nakit hareketler − ev − peder = kasada olması gereken.
// Panel ve araç aynı bloğu kullanır (harfi harfine aynı), ev harcaması kâra dokunmaz, iki taraf birbirinin kaydını siler mi bakılır.
// Çalıştır: node testler/para/kasa-defteri.mjs
import fs from "node:fs";
import path from "node:path";
import { denetci, DEPO } from "../ortak/panel.mjs";
import { ortam, git, statlar, ornekStore, satis, gun, bugunStr, tl, bekle, ekran } from "./ortak.mjs";

const d = denetci("para/kasa-defteri");
const blok = (y) => { const m = /\/\* <kasa-defteri>[\s\S]*?<\/kasa-defteri> \*\//.exec(fs.readFileSync(path.join(DEPO, y), "utf8").replace(/\r\n/g, "\n")); return m && m[0]; };
d.dogru(!!blok("public/toptanci/app.js") && blok("public/toptanci/app.js") === blok("tools/babuco.cjs"), "kasa-defteri bloğu panelde ve araçta harfi harfine aynı");

const once = (dk) => new Date(Date.now() - dk * 60000).toISOString();
/** 95.000 sayıldı (60 dk önce); sonra 10.000 nakit toplandı, 700 gider; kart/havale/iade kasaya girmez. */
function senaryo(sayimli = true) {
  const st = ornekStore();
  if (sayimli) st.kasaDefteri = [{ id: "kd1", tur: "sayim", tutar: 95000, not: "", tarih: once(60) }];
  st.sales.push(satis(st, 41, "m1", [["u1", 60, 100]], { nakit: 6000 }, once(50)), satis(st, 42, "m2", [["u2", 2]], { pos: 340 }, once(49)));
  st.counters.sale = 42;
  st.payments.push({ id: "p1", musteriId: "m2", tutar: 4000, odemeTuru: "nakit", not: "", tarih: once(40) }, { id: "p2", musteriId: "m2", tutar: 900, odemeTuru: "havale", not: "", tarih: once(39) },
    { id: "p3", musteriId: "m2", tutar: 50, odemeTuru: "iade", not: "", tarih: once(38) });
  st.expenses.push({ id: "g5", tutar: 700, kategori: "Yakıt", tur: "Yakıt", odeme: "Nakit", tarih: once(30) }, { id: "g6", tutar: 80, kategori: "Yemek", tur: "Yemek", odeme: "POS", tarih: once(29) });
  return st;
}
const defter = async (o) => JSON.parse((await o.arac(["defter", "--json"])).cikti);
const kaydetModal = async (p) => { await p.click(".modal-overlay .modal-foot .btn.ok"); await bekle(200); };

/* ---- 1) Araç + panel birlikte ---- */
const o = await ortam(senaryo());
try {
  const p = o.page, K = () => p.evaluate(() => kasaDefter(store));
  let k = await K();
  d.esit([k.kasada, k.giren, k.cikan], [104300, 10000, 700], "95.000 + 10.000 toplanan − 700 gider = 104.300 (kart, havale, iade girmedi)");
  d.esit(await defter(o), k, "araç ile panel aynı defteri hesaplıyor (bütün alanlar)");
  const gh = await p.evaluate(() => { const h = kdHareketler(Object.assign({}, store, { kasaDefteri: [] })), gunler = [...new Set(h.map((x) => localDateStr(new Date(x.tarih))))]; return gunler.map((g) => [kurus(h.filter((x) => localDateStr(new Date(x.tarih)) === g).reduce((a, x) => a + x.tutar, 0)), kasaHesap(g, g).nakitKasa]); });
  d.dogru(gh.length > 2 && gh.every((x) => x[0] === x[1]), "her günün hareket toplamı kasaHesap.nakitKasa ile aynı (" + gh.length + " gün)");

  await git(p, "anasayfa");
  const ana = await statlar(p);
  d.dogru(!("Kasadaki nakit" in ana), "defter başlayınca günlük rakam 'Kasadaki nakit' adını bırakıyor");
  d.dogru((await p.evaluate(() => document.querySelector(".kd-ana").innerText)).replace(/\u00a0/g, " ").includes(tl(104300)), "Anasayfa kartında kasada olması gereken");
  await p.click(".kd-ana button"); await bekle(200);
  d.esit((await statlar(p))["Kasada olması gereken"], tl(104300), "karta dokununca Kasa Defteri açılıyor");

  // ev harcaması panelden
  const karOnce = await p.evaluate((g) => { const x = kasaHesap(g, g); return [x.netKar, x.gider, x.nakitKasa]; }, bugunStr());
  await p.click('[data-kd="ev"]'); await p.fill("#kdTutar", "3200"); await kaydetModal(p);
  d.esit(await p.evaluate(() => (store.kasaDefteri || []).length), 1, "ne aldığı yazılmadan ev harcaması kaydedilmiyor");
  await p.fill("#kdNot", "Pazar alışverişi"); await kaydetModal(p);
  k = await K();
  d.esit(k.kasada, 101100, "3.200 ev harcaması kasadan düştü (105 − 3,2 örneği)");
  d.esit(await p.evaluate((g) => { const x = kasaHesap(g, g); return [x.netKar, x.gider, x.nakitKasa]; }, bugunStr()), karOnce, "ev harcaması net kârı, gideri ve gün kasasını değiştirmedi");
  // kartla ev harcaması
  await p.click('[data-kd="ev"]'); await p.fill("#kdTutar", "500"); await p.fill("#kdNot", "Eczane"); await p.click('[data-ptur="kart"]'); await kaydetModal(p);
  d.esit([(await K()).kasada, await p.evaluate(() => kdAyToplam(store, "ev", todayStr().slice(0, 7)))], [101100, 3700], "kartla ev harcaması kasadan çıkmıyor ama ay toplamında var");
  await bekle(1200);   // buluta gitsin

  // araçtan peder; panelin kayıtları duruyor
  const pr = await o.arac(["peder", "33.207"]);
  d.dogru(/101\.100,00 ₺ -> 67\.893,00 ₺/.test(pr.cikti) && /PROVA/.test(pr.cikti), "araç: '33.207' otuz üç bin okunuyor, prova yazmıyor");
  d.esit((await defter(o)).kasada, 101100, "prova sonrası bulut aynı");
  await o.arac(["peder", "33.207", "--kaydet"]);
  d.esit([(await defter(o)).kasada, o.bulut.deger("babuco:store").kasaDefteri.length], [67893, 4], "araç kaydı panelinkilerin yanına eklendi");
  await o.arac(["ev", "120", "Fırın", "--kaydet"]);

  // panel, aracın yazdığından habersizken yazarsa ikisi de kalır
  await p.evaluate(() => { store.kasaDefteri = store.kasaDefteri.concat([{ id: genId(), tur: "giris", tutar: 1000, not: "altın", tarih: new Date().toISOString() }]); saveStore(); });
  await bekle(2500);
  const son = await defter(o);
  d.esit(son.kasada, 67893 - 120 + 1000, "panel ile araç birbirinin defter kaydını silmiyor");

  // sayım: fark
  const kasada = son.kasada, sy = await o.arac(["kasa-say", String(kasada - 300)]);
  d.dogru(/300,00 ₺ \(eksik\)/.test(sy.cikti), "araç: sayım 300 eksik diyor");
  await o.arac(["kasa-say", String(kasada - 300), "--kaydet"]);
  d.esit([(await defter(o)).kasada, (await defter(o)).son.fark], [kasada - 300, -300], "sayımdan sonra kasa sayılan paradan devam ediyor");
  await o.arac(["ev", "300", "Sigara", "--sayimdan-once", "--kaydet"]);
  const s2 = await defter(o);
  d.esit([s2.kasada, s2.son.fark], [kasada - 300, 0], "sonradan hatırlanan, sayımdan önceki harcama farkı kapatıyor; kasadan ikinci kez düşmüyor");
  await o.arac(["sil-defter", "ev", "300", "--kaydet"]);
  d.esit((await defter(o)).son.fark, -300, "sil-defter kaydı geri alıyor");
  d.dogru((await o.arac(["sil-defter", "ev", "999", "--kaydet"])).kod !== 0, "olmayan kayıt silinmiyor");
  d.dogru((await o.arac(["ev", "50", "--kaydet"])).kod !== 0 && (await o.arac(["ev", "abc", "x", "--kaydet"])).kod !== 0, "açıklamasız ya da tutarsız ev harcaması reddediliyor");
  d.dogru((await o.arac(["kasa-say", "10", "--tarih=2099-01-01"])).kod !== 0, "gelecek zamana kayıt yok");

  await p.reload(); await p.waitForFunction(() => window.app && window.app.getStore().kasaDefteri && window.app.getStore().kasaDefteri.length > 5); await bekle(300);
  await git(p, "kasa-defteri");
  d.dogru(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Kasa Defteri 390 px'e sığıyor");
  d.dogru(await p.evaluate(() => [...document.querySelectorAll("#content [data-kd], #content [data-kdsil]")].every((b) => b.getBoundingClientRect().height >= 44)), "düğmeler en az 44 px");
  if (process.env.EKRAN_DIZIN) { await p.screenshot({ path: process.env.EKRAN_DIZIN + "/kd-defter.png", fullPage: true }); await p.click('[data-kd="ev"]'); await bekle(200); await p.screenshot({ path: process.env.EKRAN_DIZIN + "/kd-ev.png" }); await p.click(".modal-overlay .x"); await git(p, "anasayfa"); await p.screenshot({ path: process.env.EKRAN_DIZIN + "/kd-ana.png" }); await git(p, "kasa-defteri"); }
  // panelden silme
  const say = await p.evaluate(() => store.kasaDefteri.length);
  await p.click(".kd-gun [data-kdsil], [data-kdsil]"); await bekle(200);
  d.esit(await p.evaluate(() => store.kasaDefteri.length), say - 1, "panelden kayıt siliniyor");
} finally { await o.kapat(); }

/* ---- 3) Hesaplar, aktarma, ödenecekler ---- */
const h = await ortam(senaryo());
try {
  const p = h.page, oz = async () => JSON.parse((await h.arac(["defter", "--json", "--ozet"])).cikti), K = (...a) => h.arac([...a, "--kaydet"]);
  await K("hesap-ekle", "Hesabım", "9.000"); await K("hesap-ekle", "Eşimin hesabı", "18.000");
  let z = await oz();
  d.esit([z.kasa, z.hesaplar.map((x) => [x.ad, x.bakiye, x.varsayilan]), z.toplam], [104300, [["Hesabım", 9000, true], ["Eşimin hesabı", 18000, false]], 131300], "iki hesap açıldı; eski havaleler (900) bakiyenin içinde sayıldı, kasa değişmedi");
  d.dogru((await h.arac(["hesap-ekle", "hesabım", "5"])).kod !== 0, "aynı adda ikinci hesap açılmıyor");
  await K("tahsilat", "Örnek Çay Ocağı", "2000", "--tur=havale"); await K("tahsilat", "Örnek Çay Ocağı", "700", "--tur=kart");
  z = await oz(); d.esit([z.kasa, z.hesaplar[0].bakiye, z.hesaplar[1].bakiye], [104300, 11000, 18000], "müşteri havalesi Hesabım'a eklendi; kart hiçbirine girmedi (pederin)");
  await K("ev", "500", "Eczane", "--hesap=eşimin"); await K("ev", "300", "Benzinlik market", "--kart"); await K("para-aktar", "kasa", "Hesabım", "4.300");
  z = await oz(); d.esit([z.kasa, z.hesaplar[0].bakiye, z.hesaplar[1].bakiye, z.toplam], [100000, 15000, 17500, 132500], "ev harcaması seçilen hesaptan düştü; aktarma toplamı değiştirmedi");
  const e0 = h.bulut.deger("babuco:store").expenses.length;
  await K("odenecek", "5.100", "Elektrik"); await K("odenecek", "7.000", "Sigorta", "--vade=2027-01-05");
  z = await oz(); d.esit([z.toplam, z.odenecek.map((x) => x.ad), z.odenecekToplam, z.kalan], [132500, ["Sigorta", "Elektrik"], 12100, 120400], "ödenecekler parayı düşürmüyor, 'çıkınca kalan'ı gösteriyor");
  await K("odendi", "Elektrik", "--hesap=Hesabım");
  z = await oz(); d.esit([z.hesaplar[0].bakiye, z.odenecek.length, z.toplam], [9900, 1, 127400], "ödenince listeden çıktı, hesaptan bir kez düştü");
  d.esit(h.bulut.deger("babuco:store").expenses.length, e0, "ev ödemesi işletme giderine yazılmadı");
  const pr = await h.arac(["hesap-say", "eşimin", "17.000"]); d.dogru(/500,00 ₺ \(eksik\)/.test(pr.cikti), "hesap bakiyesi girilince fark görünüyor");
  d.dogru((await h.arac(["ev", "50", "x", "--hesap=yok"])).kod !== 0 && (await h.arac(["para-aktar", "kasa", "kasa", "5"])).kod !== 0, "olmayan hesap ve kendine aktarma reddediliyor");

  // panel: aynı rakamlar, Ödedim (iş gideri) ve hesaptan ev harcaması
  await p.reload(); await p.waitForFunction(() => window.app && (window.app.getStore().hesaplar || []).length === 2 && window.app.getStore().kasaDefteri.length > 6); await bekle(300);
  d.esit(await p.evaluate(() => kdOzet(store)), await oz(), "panel ile araç aynı özeti veriyor");
  await git(p, "kasa-defteri");
  const st = await statlar(p); d.esit([st["Hesabım"], st["Eşimin hesabı"], st["Toplam para"]], [tl(9900), tl(17500), tl(127400)], "ekranda hesaplar ve toplam para");
  d.dogru(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "hesaplı ekran 390 px'e sığıyor");
  d.dogru(await p.evaluate(() => [...document.querySelectorAll("#content button[data-kdbak], #content button[data-kdode], #content [data-act], #content .kd-hh summary")].every((b) => b.getBoundingClientRect().height >= 44)), "yeni düğmeler en az 44 px");
  if (process.env.EKRAN_DIZIN) await p.screenshot({ path: process.env.EKRAN_DIZIN + "/kd-hesap.png", fullPage: true });
  await p.click("[data-kdode]"); await bekle(150);
  if (process.env.EKRAN_DIZIN) await p.screenshot({ path: process.env.EKRAN_DIZIN + "/kd-odedim.png" });
  await p.click("#kdIs"); await kaydetModal(p);
  let r = await p.evaluate(() => { const x = kdOzet(store); return [x.kasa, x.odenecek.length, store.expenses[store.expenses.length - 1].kategori, store.expenses[store.expenses.length - 1].tutar]; });
  d.esit(r, [93000, 0, "Sigorta", 7000], "Ödedim + iş gideri: nakitten düştü, gidere yazıldı, listeden kalktı");
  await p.click('[data-kd="ev"]'); await p.fill("#kdTutar", "100"); await p.fill("#kdNot", "Market"); await p.click('#kdYer [data-kdyer]:nth-child(3)'); await kaydetModal(p);
  r = await p.evaluate(() => { const x = kdOzet(store); return [x.kasa, x.hesaplar[1].bakiye]; }); d.esit(r, [93000, 17400], "panelden ev harcaması seçilen hesaptan düşüyor");
  await p.click('[data-act="kdaktar"]'); await p.fill('.modal-overlay [data-k="tutar"]', "1000"); await kaydetModal(p);
  r = await p.evaluate(() => { const x = kdOzet(store); return [x.kasa, x.hesaplar[0].bakiye]; }); d.esit(r, [92000, 10900], "panelden kasa → Hesabım aktarma");
  await p.click('[data-kd="odenecek"]'); await p.fill("#kdTutar", "250"); await p.fill("#kdNot", "Su"); await kaydetModal(p);
  await p.click("[data-kdbak]"); await p.fill("#kdTutar", "11000"); await kaydetModal(p);
  r = await p.evaluate(() => { const x = kdOzet(store); return [x.hesaplar[0].bakiye, x.odenecekToplam, kasaDefter(store, x.hesaplar[0].id).son.fark]; }); d.esit(r, [11000, 250, 100], "panelden ödenecek ekleme ve bakiye düzeltme (fark 100)");
  await bekle(2000); d.esit(await oz(), await p.evaluate(() => kdOzet(store)), "panelin yazdıkları buluta gitti, araç aynısını okuyor");
} finally { await h.kapat(); }

/* ---- 2) Defter başlamadan ---- */
const b = await ortam(senaryo(false));
try {
  const p = b.page;
  await git(p, "anasayfa");
  d.dogru("Kasadaki nakit" in (await statlar(p)), "defter başlamadan eski ekran değişmiyor");
  await git(p, "kasa-defteri");
  await p.click('.kd-basla [data-kd="sayim"]'); await p.fill("#kdTutar", "38500"); await kaydetModal(p);
  const k = await p.evaluate(() => kasaDefter(store));
  d.esit([k.basladi, k.kasada, k.son.fark], [true, 38500, null], "ilk sayım defteri başlatıyor; önceki satışlar sayılan paranın içinde");
} finally { await b.kapat(); }
d.bitir();
