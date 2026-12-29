// Geliver kargo bağlantısı: anahtar kaydı, fiyat alma, kargo oluşturma, takip ve Geliver'in gönderdiği durum bildirimleri.
import { createClient } from "npm:@supabase/supabase-js@2";
import { Buffer } from "node:buffer";
import { createHmac, timingSafeEqual } from "node:crypto";

const url = Deno.env.get("SUPABASE_URL")!;
const API = Deno.env.get("GELIVER_URL") ?? "https://api.geliver.io/api/v1";
const BILDIRIM = url + "/functions/v1/kargo";
const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const bas = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};
// deno-lint-ignore no-explicit-any
type N = Record<string, any>;
const yanit = (g: unknown, s = 200) => new Response(JSON.stringify(g), { status: s, headers: bas });
class Red extends Error {}
const red = (m: string): never => { throw new Red(m); };
const metin = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

async function rpc(ad: string, p: N = {}) {
  const { data, error } = await db.rpc(ad, p);
  if (error) { if (error.code === "P0001") red(error.message); throw error; }
  return data;
}

/* ---------- Geliver ---------- */
class GeliverHata extends Error {
  kesin: boolean; kod: string;
  constructor(m: string, kod: string, kesin: boolean) { super(m); this.kod = kod; this.kesin = kesin; } // kesin: istek işlenmedi, güvenle yeniden denenebilir
}
const HATA: Record<string, string> = {
  E1055: "Geliver bu anahtara izin vermiyor. Ayarlar sayfasından anahtarı yenileyin.",
  E1064: "Bu fiyatın süresi dolmuş. Fiyatları yeniden alın.",
  E1066: "Geliver bakiyeniz bu kargo için yetersiz. Geliver’den bakiye yükleyip yeniden deneyin.",
  E1068: "Geliver’de varsayılan gönderici adresiniz yok. Geliver’de Adresler sayfasından seçin.",
  E1056: "Geliver alıcı adresini kabul etmedi. İlçeyi ve adresi kontrol edin.",
};
let anahtar = "";
async function geliver(yontem: string, yol: string, govde?: unknown, token = anahtar): Promise<N> {
  let r: Response, j: N;
  try {
    // Kendiliğinden yeniden deneme yok: satın alma isteği iki kez gitmesin.
    r = await fetch(API + yol, { method: yontem, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: govde === undefined ? undefined : JSON.stringify(govde), signal: AbortSignal.timeout(25000) });
    j = await r.json();
  } catch (e) { console.error("geliver", yontem, yol, String(e)); throw new GeliverHata("Geliver yanıt vermedi. Biraz sonra yeniden deneyin.", "", false); }
  if (r.ok && j?.result !== false) return j?.data ?? j;
  const kod = String(j?.code ?? "");
  console.error("geliver", yontem, yol, r.status, kod, j?.message, j?.additionalMessage);
  if (r.status === 401 || r.status === 403) throw new GeliverHata("Geliver anahtarı geçersiz. Ayarlar sayfasından yeni anahtar girin.", kod, true);
  throw new GeliverHata(HATA[kod] ?? `Geliver işlemi kabul etmedi: ${metin(j?.additionalMessage, 200) || metin(j?.message, 200) || "bilinmeyen hata"}`, kod, r.status < 500 || !!kod);
}
const liste = (x: unknown): N[] => Array.isArray(x) ? x : Array.isArray((x as N)?.data) ? (x as N).data : [];
const alinmis = (s: N) => /[1-9a-f]/i.test(String(s?.acceptedOfferID ?? ""));
const FIRMA: Record<string, string> = { SURAT: "Sürat Kargo", YURTICI: "Yurtiçi Kargo", ARAS: "Aras Kargo", MNG: "MNG Kargo", PTT: "PTT Kargo", HEPSIJET: "hepsiJET", SENDEO: "Sendeo", KOLAYGELSIN: "Kolay Gelsin", UPS: "UPS", DHL: "DHL", TRENDYOL: "Trendyol Express", GELIVER: "Geliver" };
const firma = (kod: unknown) => { const k = String(kod ?? ""), b = k.split("_")[0]; return FIRMA[k] ?? FIRMA[b] ?? (b ? b[0] + b.slice(1).toLowerCase() : ""); };
const HIZMET: Record<string, string> = { STANDART: "Standart", BUGUN: "Bugün teslim", YARIN: "Yarın teslim", HIZLI: "Hızlı" };
const hizmet = (kod: unknown) => { const [b, ...r] = String(kod ?? "").split("_"); const h = r.join("_"); return firma(b) + (h ? ", " + (HIZMET[h] ?? h.toLowerCase().replace(/_/g, " ")) : ""); };
const adres = (v: unknown) => { const s = metin(v, 600); return /^https?:\/\//.test(s) ? s : ""; };
const tarih = (v: unknown) => { const t = Date.parse(String(v ?? "")); return t > 0 ? new Date(t).toISOString() : null; };
const ozet = (s: N) => ({
  firma: firma(s.providerCode || s.providerServiceCode || s.acceptedOffer?.providerCode || s.acceptedOffer?.providerServiceCode), takip_no: metin(s.trackingNumber, 80), takip_url: adres(s.trackingUrl), etiket_url: adres(s.labelURL), barkod: metin(s.barcode, 80),
  kod: metin(s.trackingStatus?.trackingStatusCode, 40), altkod: metin(s.trackingStatus?.trackingSubStatusCode, 60), detay: metin(s.trackingStatus?.statusDetails, 300), konum: metin(s.trackingStatus?.locationName, 120), tarih: tarih(s.trackingStatus?.statusDate),
});
const sade = (s: string) => s.toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[^a-z0-9]/g, "");

/* ---------- Yetki ---------- */
async function kim(req: Request): Promise<N> {
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  const { data: { user } } = await db.auth.getUser(jwt);
  const { data } = user ? await db.from("uyeler").select("id,rol,durum,eposta").eq("id", user.id).maybeSingle() : { data: null };
  return data?.durum === "aktif" ? data : red("Oturumunuz sona ermiş. Yeniden giriş yapın.");
}
async function tek(tablo: string, sutun: string, deger: unknown, sec = "*"): Promise<N | null> {
  const { data, error } = await db.from(tablo).select(sec).eq(sutun, deger).maybeSingle();
  if (error) throw error;
  return data as N | null;
}
const ilKodu = async (il: string) => liste(await geliver("GET", "/cities?countryCode=TR")).find((c) => sade(String(c.name ?? "")) === sade(il))?.cityCode ?? red("Geliver bu ili tanımadı.");

/* ---------- Geliver'den gelen durum bildirimi ---------- */
async function bildirim(req: Request) {
  const govde = Buffer.from(await req.arrayBuffer()), h = (k: string) => req.headers.get("x-geliver-" + k) ?? "";
  const { geliver_imza } = await rpc("gizli_oku") as N;
  const z = h("timestamp"), id = h("delivery-id"), imza = h("signature");
  if (!geliver_imza || !/^\d+$/.test(z) || !id || !/^v1=[0-9a-f]{64}$/i.test(imza) || Math.abs(Number(z) - Date.now() / 1000) > 300) return yanit({}, 401);
  const beklenen = createHmac("sha256", geliver_imza).update(`${z}.${id}.`).update(govde).digest();
  if (!timingSafeEqual(beklenen, Buffer.from(imza.slice(3), "hex"))) return yanit({}, 401);
  const g = JSON.parse(govde.toString("utf8"));
  // Geliver hesabı elyapa.com ile ortak: panelde olmayan gönderiler kargo_yaz içinde sessizce geçilir.
  if (g.event === "TRACK_UPDATED" && typeof g.data?.id === "string") await rpc("kargo_yaz", { p_gonderi: g.data.id, p: ozet(g.data) });
  return yanit({ tamam: true });
}

/* ---------- İşlemler ---------- */
const isler: Record<string, (g: N, ben: N) => Promise<unknown>> = {
  async bagla(g) {
    const token = metin(g.anahtar, 4000).replace(/^Bearer\s+/i, "");
    if (!/^[\x21-\x7e]{16,}$/.test(token)) red("Anahtar eksik görünüyor. Geliver’den tamamını kopyalayıp yapıştırın.");
    const org = await geliver("GET", "/organizations/me", undefined, token);
    let eposta = "", bildirimVar = false;
    if (org.defaultSenderAddressID) eposta = metin((await geliver("GET", "/addresses/" + org.defaultSenderAddressID, undefined, token).catch(() => ({} as N))).email, 160);
    await rpc("gizli_yaz", { p: { geliver_anahtar: token, geliver_org: metin(org.organizationID, 64), geliver_eposta: eposta } });
    try { // Bu panelin eski aboneliği varsa yenisiyle değişir; başka sitelerinkine dokunulmaz.
      for (const w of liste(await geliver("GET", "/webhook", undefined, token))) if (w.url === BILDIRIM) await geliver("DELETE", "/webhook/" + w.id, undefined, token);
      const w = await geliver("POST", "/webhook", { type: "TRACK_UPDATED", url: BILDIRIM }, token);
      if (w.secret) { await rpc("gizli_yaz", { p: { geliver_imza: String(w.secret) } }); bildirimVar = true; }
    } catch (e) { console.error("webhook", String(e)); }
    return { gonderici: !!org.defaultSenderAddressID, bildirim: bildirimVar };
  },
  async hazirla(g) {
    const o = await tek("siparisler", "id", g.siparis, "il,ilce") ?? red("Sipariş bulunamadı.");
    const kod = await ilKodu(o.il), ilceler = liste(await geliver("GET", "/districts?countryCode=TR&cityCode=" + encodeURIComponent(kod))).map((d) => String(d.name ?? "")).filter(Boolean).sort((a, b) => a.localeCompare(b, "tr"));
    return { ilceler, ilce: ilceler.find((x) => sade(x) === sade(o.ilce)) ?? "" };
  },
  async teklif(g, ben) {
    const o = await tek("siparisler", "id", g.siparis, "*,siparis_kalemleri(ad,adet)") ?? red("Sipariş bulunamadı.");
    if (!["yeni", "hazirlaniyor"].includes(o.durum)) red("Bu sipariş artık gönderilecekler arasında değil.");
    const olcu = (v: unknown, ad: string, max: number) => { const n = Number(String(v ?? "").replace(",", ".")); return n > 0 && n <= max ? String(n) : red(`${ad} için geçerli bir sayı yazın.`); };
    const paket = { width: olcu(g.en, "En", 300), length: olcu(g.boy, "Boy", 300), height: olcu(g.yuk, "Yükseklik", 300), weight: olcu(g.kg, "Ağırlık", 100), distanceUnit: "cm", massUnit: "kg" };
    const ilce = metin(g.ilce, 80) || red("İlçeyi seçin.");
    const eski = await tek("kargolar", "siparis", o.id);
    if (eski) {
      if (eski.asama !== "teklif") red("Bu siparişin kargosu zaten oluşturulmuş.");
      const s = await geliver("GET", "/shipments/" + eski.gonderi_id).catch(() => null);
      if (s && alinmis(s)) { await rpc("kargo_yaz", { p_gonderi: eski.gonderi_id, p: ozet(s), p_hazir: true }); return { hazir: true }; } // Geliver ekranından alınmış
      if (s) await geliver("DELETE", "/shipments/" + eski.gonderi_id).catch(() => null);
    }
    const { geliver_eposta } = await rpc("gizli_oku") as N;
    let s = await geliver("POST", "/shipments", {
      test: false, ...paket, items: o.siparis_kalemleri.map((k: N) => ({ title: k.ad, quantity: k.adet })),
      // Geliver e-postayı zorunlu tutuyor: bayi müşterininkini yazmadıysa firmanın adresi gider.
      recipientAddress: { name: o.musteri, email: o.eposta || geliver_eposta || ben.eposta, phone: "+9" + o.telefon, address1: o.adres.replace(/\s+/g, " "), countryCode: "TR", cityCode: await ilKodu(o.il), districtName: ilce },
      productPaymentOnDelivery: false, order: { sourceCode: "API", sourceIdentifier: "https://elyapabayi.com", orderNumber: "BAYI-" + o.id },
    });
    const id = String(s.id ?? "") || red("Geliver gönderi numarası vermedi. Yeniden deneyin.");
    await rpc("kargo_teklif", { p_siparis: o.id, p_gonderi: id });
    for (let i = 0; i < 12 && Number(s.offers?.percentageCompleted ?? 0) < 100; i++) { await new Promise((r) => setTimeout(r, 1000)); s = await geliver("GET", "/shipments/" + id); }
    const teklifler = liste(s.offers?.list).filter((t) => t.id).map((t) => ({ id: t.id, ad: hizmet(t.providerServiceCode || t.providerCode), tutar: Math.round(Number(t.totalAmountLocal && Number(t.totalAmountLocal) ? t.totalAmountLocal : t.totalAmount) * 100), sure: metin(t.averageEstimatedTimeHumanReadible, 60) })).filter((t) => t.tutar >= 0).sort((a, b) => a.tutar - b.tutar);
    if (!teklifler.length) red("Geliver bu paket ve adres için fiyat vermedi. İlçeyi ve paket ölçülerini kontrol edin.");
    return { gonderi: id, teklifler };
  },
  async al(g, ben) {
    const k = await tek("kargolar", "siparis", g.siparis) ?? red("Önce kargo fiyatlarını alın.");
    if (k.asama === "hazir") return { hazir: true };
    const yol = "/shipments/" + k.gonderi_id, bitir = async (s: N) => { await rpc("kargo_yaz", { p_gonderi: k.gonderi_id, p: ozet(s), p_hazir: true }); return { hazir: true }; };
    const s = await geliver("GET", yol);
    if (alinmis(s)) return bitir(s);
    if (k.asama === "aliniyor") {
      if (Date.now() - Date.parse(k.guncel) < 120000) red("Kargo oluşturuluyor. İki dakika sonra yeniden deneyin.");
      await rpc("kargo_al_geri", { p_siparis: k.siparis });
    }
    const teklif = metin(g.teklif, 64);
    if (k.gonderi_id !== g.gonderi || !liste(s.offers?.list).some((t) => t.id === teklif)) red("Fiyatlar değişmiş. Fiyatları yeniden alın.");
    await rpc("kargo_al_basla", { p_siparis: k.siparis, p_gonderi: k.gonderi_id, p_yapan: ben.id });
    try {
      const t = await geliver("POST", "/transactions", { offerID: teklif });
      return bitir({ ...s, ...(t.shipment ?? {}) });
    } catch (e) {
      if (!(e instanceof GeliverHata)) throw e;
      const son = await geliver("GET", yol).catch(() => null); // yanıt kaybolduysa sonucu kaydından öğren
      if (son && alinmis(son)) return bitir(son);
      if (e.kesin) { await rpc("kargo_al_geri", { p_siparis: k.siparis }); throw e; }
      return red("Geliver yanıt vermedi, kargonun oluşup oluşmadığı belli değil. İki dakika sonra bu sayfadan yeniden deneyin; oluştuysa ikinci kez ücret alınmaz.");
    }
  },
  async etiket(g) { // barkodlu PDF'i panele taşır; tarayıcı başka sitedeki dosyayı doğrudan yazdıramaz
    let k = await tek("kargolar", "siparis", g.siparis);
    if (k?.asama !== "hazir") red("Bu siparişin kargosu henüz oluşturulmadı.");
    if (!k!.etiket_url) { await rpc("kargo_yaz", { p_gonderi: k!.gonderi_id, p: ozet(await geliver("GET", "/shipments/" + k!.gonderi_id)) }); k = await tek("kargolar", "siparis", g.siparis); }
    if (!k!.etiket_url) red("Geliver barkodu henüz hazırlamadı. Birkaç saniye sonra yeniden deneyin.");
    const r = await fetch(k!.etiket_url, { signal: AbortSignal.timeout(25000) }).catch(() => null), b = r?.ok ? new Uint8Array(await r.arrayBuffer()) : null;
    if (!b || new TextDecoder().decode(b.slice(0, 5)) !== "%PDF-") { console.error("etiket", r?.status, r?.headers.get("content-type")); red("Barkod dosyası Geliver’den alınamadı. Biraz sonra yeniden deneyin."); }
    return new Response(b, { headers: { ...bas, "Content-Type": "application/octet-stream" } });
  },
  async yenile(g, ben) {
    const o = await tek("siparisler", "id", g.siparis, "id,bayi"), k = o && (ben.rol === "yonetici" || o.bayi === ben.id) ? await tek("kargolar", "siparis", o.id) : null;
    if (k?.asama !== "hazir" || ["DELIVERED", "RETURNED"].includes(k.kod) || Date.now() - Date.parse(k.guncel) < 120000) return { degisti: false };
    const p = ozet(await geliver("GET", "/shipments/" + k.gonderi_id));
    await rpc("kargo_yaz", { p_gonderi: k.gonderi_id, p });
    return { degisti: p.kod !== k.kod || p.altkod !== k.altkod || (!!p.takip_no && p.takip_no !== k.takip_no) || (!!p.takip_url && p.takip_url !== k.takip_url) };
  },
  async iptal(g) {
    const k = await tek("kargolar", "siparis", g.siparis) ?? red("Bu siparişin kargosu yok.");
    if (k.asama === "aliniyor") red("Kargo oluşturuluyor. İki dakika sonra yeniden deneyin.");
    if (!["", "PRE_TRANSIT"].includes(k.kod)) red("Kargo yola çıkmış, buradan iptal edilemez.");
    await geliver("DELETE", "/shipments/" + k.gonderi_id);
    await rpc("kargo_sil", { p_siparis: k.siparis });
    return {};
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: bas });
  try {
    if (req.headers.has("x-geliver-signature")) return await bildirim(req);
    const g = await req.json(), ben = await kim(req);
    if (!Object.hasOwn(isler, g.is)) red("Geçersiz istek.");
    if (g.is !== "yenile" && ben.rol !== "yonetici") red("Bu işlem için yetkiniz yok.");
    if (g.is !== "bagla") {
      if (!Number.isSafeInteger(g.siparis)) red("Sipariş bulunamadı.");
      anahtar = (await rpc("gizli_oku") as N).geliver_anahtar || red("Geliver henüz bağlanmamış. Ayarlar sayfasından anahtarınızı girin.");
    }
    const c = await isler[g.is](g, ben);
    return c instanceof Response ? c : yanit(c);
  } catch (e) {
    if (e instanceof Red || e instanceof GeliverHata) return yanit({ hata: e.message });
    console.error(e);
    return yanit({ hata: "İşlem tamamlanamadı. Biraz sonra yeniden deneyin." }, req.headers.has("x-geliver-signature") ? 500 : 200);
  }
});
