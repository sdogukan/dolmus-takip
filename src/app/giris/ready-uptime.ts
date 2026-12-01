/**
 * YALNIZ SUNUCU: /giris sürüm satırının çalışma süresi, ready ucunun
 * (`../api/v1/health/ready/route.ts`) AYNI süreç içinde çağrılan GET'inin
 * 200 gövdesindeki `uptimeSeconds` alanından okunur — tarayıcı bu uca
 * istek atmaz (Caddy onu dışarıya 404 verir) ve süre burada hesaplanmaz.
 *
 * Her istekte yeniden okunur (önbellek yok). Her başarısızlık (503, fırlatma,
 * bozuk gövde, geçersiz değer) `undefined` döner ve sayfa yalnız sürümü
 * gösterir; giriş formu hiçbir durumda bozulmaz. DB hazır değilken ready
 * ucu kendi log satırını zaten yazar, burada ayrıca log yazılmaz.
 *
 * `page.tsx` dosyası Next'in sayfa dışa aktarımlarından başkasını
 * taşıyamadığı için ayrı modüldedir.
 */
import { GET as readyGet } from "../api/v1/health/ready/route";

export async function readReadyUptimeSeconds(): Promise<number | undefined> {
  try {
    const response = readyGet();
    if (response.status !== 200) return undefined;
    const body: unknown = await response.json();
    if (typeof body !== "object" || body === null || !("uptimeSeconds" in body)) return undefined;
    const { uptimeSeconds } = body;
    return typeof uptimeSeconds === "number" && Number.isSafeInteger(uptimeSeconds) && uptimeSeconds >= 0
      ? uptimeSeconds
      : undefined;
  } catch {
    return undefined;
  }
}
