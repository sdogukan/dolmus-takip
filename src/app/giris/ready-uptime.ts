/**
 * YALNIZ SUNUCU: /giris sürüm satırının çalışma süresi ve sunucu saati, ready
 * ucunun (`../api/v1/health/ready/route.ts`) AYNI süreç içinde çağrılan
 * GET'inin 200 gövdesindeki `uptimeSeconds` ve `serverTime` alanlarından
 * okunur — tarayıcı bu uca istek atmaz (Caddy onu dışarıya 404 verir) ve
 * süre/saat burada hesaplanmaz. İki değer de TEK ready çağrısının TEK
 * gövdesinden çıkar (iki çağrı DB okumasını ve 503 logunu ikiler).
 *
 * `serverTime` yalnız `toISOString()` biçiminde geçerli bir UTC anıysa
 * Europe/Istanbul "HH:MM"e çevrilir (K3, `../../lib/work-time.ts`); cihazın
 * veya sürecin saat dilimi kullanılmaz. Saat sayfanın sunucuda çizildiği
 * andır, tarayıcıda canlı güncellenmez.
 *
 * Her istekte yeniden okunur (önbellek yok). Her başarısızlık (503, fırlatma,
 * bozuk gövde, geçersiz değer) ilgili alanı boş bırakır ve sayfa yalnız
 * sürümü (ve varsa geçerli diğer değeri) gösterir; giriş formu hiçbir
 * durumda bozulmaz. DB hazır değilken ready ucu kendi log satırını zaten
 * yazar, burada ayrıca log yazılmaz.
 *
 * `page.tsx` dosyası Next'in sayfa dışa aktarımlarından başkasını
 * taşıyamadığı için ayrı modüldedir.
 */
import { GET as readyGet } from "../api/v1/health/ready/route";
import { istanbulWallClock } from "../../lib/work-time";

export interface ReadyVersionInfo {
  uptimeSeconds?: number;
  /** Sunucu saati, Europe/Istanbul "HH:MM". */
  serverClock?: string;
}

function readUptimeSeconds(body: object): number | undefined {
  if (!("uptimeSeconds" in body)) return undefined;
  const { uptimeSeconds } = body;
  return typeof uptimeSeconds === "number" && Number.isSafeInteger(uptimeSeconds) && uptimeSeconds >= 0
    ? uptimeSeconds
    : undefined;
}

function readServerClock(body: object): string | undefined {
  if (!("serverTime" in body)) return undefined;
  const { serverTime } = body;
  if (typeof serverTime !== "string") return undefined;
  const ms = Date.parse(serverTime);
  // Yalnız ready ucunun ürettiği biçim kabul edilir; Date.parse'ın gevşek
  // kabul ettiği metinler ("2026-09-14", "2026-02-30T…") gidiş-dönüşte düşer.
  if (!Number.isFinite(ms) || new Date(ms).toISOString() !== serverTime) return undefined;
  return istanbulWallClock(serverTime).time;
}

export async function readReadyVersionInfo(): Promise<ReadyVersionInfo> {
  try {
    const response = readyGet();
    if (response.status !== 200) return {};
    const body: unknown = await response.json();
    if (typeof body !== "object" || body === null) return {};
    return { uptimeSeconds: readUptimeSeconds(body), serverClock: readServerClock(body) };
  } catch {
    return {};
  }
}
