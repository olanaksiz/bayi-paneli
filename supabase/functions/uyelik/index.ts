// Bayilik başvurusu, yöneticinin bayi eklemesi, düzenlemesi ve şifre yenilemesi. Kimlik denetimi burada yapılır.
import { createClient } from "npm:@supabase/supabase-js@2";

const url = Deno.env.get("SUPABASE_URL")!;
const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const bas = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};
const yanit = (g: unknown, s = 200) => new Response(JSON.stringify(g), { status: s, headers: bas });
const red = (m: string) => yanit({ hata: m });
const metin = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const sifreUygun = (s: unknown): s is string => typeof s === "string" && s.length >= 8 && new TextEncoder().encode(s).length <= 72;

const okuUye = (g: Record<string, unknown>) => ({
  ad: metin(g.ad, 120), eposta: metin(g.eposta, 160).toLowerCase(), telefon: metin(g.telefon, 11),
  instagram: metin(g.instagram, 80).replace(/^@+/, ""), tiktok: metin(g.tiktok, 80).replace(/^@+/, ""), diger_hesap: metin(g.diger_hesap, 160), il: metin(g.il, 40), fatura: metin(g.fatura, 300),
});
/** Üye bilgilerindeki sorunu döndürür; sorun yoksa boş metin. */
async function kusur(u: ReturnType<typeof okuUye>) {
  if (!u.ad || !u.il) return "Zorunlu alanları doldurun.";
  if (!u.instagram && !u.tiktok && !u.diger_hesap) return "En az bir sosyal medya hesabınızı yazın.";
  if (!/^0[2-5]\d{9}$/.test(u.telefon)) return "Telefon numarasını kontrol edin.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u.eposta)) return "E-posta adresi geçerli görünmüyor.";
  // Bu proje Yarımburgazspor sitesiyle ortak: oranın yönetici e-postaları burada kullanılamaz.
  const { data, error } = await db.from("sohbet_yoneticiler").select("eposta").eq("eposta", u.eposta);
  if (error) throw error;
  return data.length ? "Bu e-posta kullanılamaz. Başka bir e-posta kullanın." : "";
}

async function yoneticiMi(req: Request) {
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  const { data: { user } } = await db.auth.getUser(jwt);
  if (!user) return false;
  const { data: ben } = await db.from("uyeler").select("rol,durum").eq("id", user.id).maybeSingle();
  return ben?.rol === "yonetici" && ben.durum === "aktif";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: bas });
  try {
    const g = await req.json();
    if (g.is === "basvuru" || g.is === "bayiEkle") {
      const ekle = g.is === "bayiEkle";
      if (ekle) {
        if (!await yoneticiMi(req)) return red("Bu işlem için yetkiniz yok.");
      } else {
        const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
        const { data: izin, error: e0 } = await db.rpc("deneme_say", { p_anahtar: "basvuru|" + ip, p_sinir: 10 });
        if (e0) throw e0;
        if (!izin) return red("Çok fazla deneme yapıldı. 15 dakika sonra yeniden deneyin.");
      }
      const u = { ...okuUye(g), hakkinda: metin(g.hakkinda, 500) };
      const k = await kusur(u);
      if (k) return red(k);
      if (!sifreUygun(g.sifre)) return red("Şifre en az 8 karakter olmalı.");
      const kod = metin(g.davet, 12).toUpperCase(); // arkadaş davet bağlantısı; geçersiz kod başvuruyu engellemez
      const eden = /^[0-9A-F]{7}$/.test(kod) ? (await db.from("uyeler").select("id").eq("davet_kodu", kod).eq("rol", "bayi").eq("durum", "aktif").maybeSingle()).data?.id ?? null : null;
      const { data, error } = await db.auth.admin.createUser({ email: u.eposta, password: g.sifre, email_confirm: true });
      if (error) {
        if (error.code === "email_exists") return red(ekle ? "Bu e-posta zaten kayıtlı. Bayiler listesine bakın ya da başka bir e-posta yazın." : "Bu e-posta ile daha önce başvuru yapılmış.");
        if (error.code === "weak_password") return red("Şifre çok kolay. Daha güçlü bir şifre seçin.");
        throw error;
      }
      const { error: e2 } = await db.from("uyeler").insert({ id: data.user.id, ...u, davet_eden: eden, durum: ekle ? "aktif" : "bekliyor" });
      if (e2) { await db.auth.admin.deleteUser(data.user.id); throw e2; }
      return yanit(ekle ? { tamam: true, id: data.user.id } : { tamam: true });
    }
    if (g.is === "bayiDuzenle") {
      if (!await yoneticiMi(req)) return red("Bu işlem için yetkiniz yok.");
      const { data: hedef } = await db.from("uyeler").select("id,rol,eposta").eq("id", metin(g.uye, 36)).maybeSingle();
      if (hedef?.rol !== "bayi") return red("Yalnız bayi bilgileri düzenlenebilir.");
      const u = okuUye(g), k = await kusur(u);
      if (k) return red(k);
      const degisti = u.eposta !== hedef.eposta;
      if (degisti) {
        const { error } = await db.auth.admin.updateUserById(hedef.id, { email: u.eposta, email_confirm: true });
        if (error?.code === "email_exists") return red("Bu e-posta başka bir hesapta kayıtlı.");
        if (error) throw error;
      }
      const { error } = await db.from("uyeler").update(u).eq("id", hedef.id);
      if (error) {
        if (degisti) await db.auth.admin.updateUserById(hedef.id, { email: hedef.eposta, email_confirm: true });
        throw error;
      }
      return yanit({ tamam: true });
    }
    if (g.is === "sifre") {
      if (!await yoneticiMi(req)) return red("Bu işlem için yetkiniz yok.");
      const { data: hedef } = await db.from("uyeler").select("id,rol").eq("id", metin(g.uye, 36)).single();
      if (hedef?.rol !== "bayi") return red("Yalnız bayi şifresi yenilenebilir.");
      if (!sifreUygun(g.sifre)) return red("Şifre en az 8 karakter olmalı.");
      const { error } = await db.auth.admin.updateUserById(hedef.id, { password: g.sifre });
      if (error) throw error;
      return yanit({ tamam: true });
    }
    return red("Geçersiz istek.");
  } catch (e) {
    console.error(e);
    return yanit({ hata: "İşlem tamamlanamadı. Biraz sonra yeniden deneyin." }, 500);
  }
});
