/**
 * YALNIZ SUNUCU: /giris sürüm satırının çalışma süresi, sunucu saati, saat
 * dilimi, ortamı, Node sürümü, işletim sistemi platformu ve işlemci mimarisi,
 * ready ucunun (`../api/v1/health/ready/route.ts`) AYNI süreç içinde çağrılan
 * GET'inin 200 gövdesindeki `uptimeSeconds`, `serverTime`, `timeZone`,
 * `environment`, `nodeVersion`, `osPlatform` ve `arch` alanlarından okunur —
 * tarayıcı bu uca istek atmaz (Caddy onu dışarıya 404 verir) ve süre/saat
 * burada hesaplanmaz. Yedi değer de TEK ready çağrısının TEK gövdesinden çıkar
 * (iki çağrı DB okumasını ve 503 logunu ikiler).
 *
 * `serverTime` yalnız `toISOString()` biçiminde geçerli bir UTC anıysa
 * Europe/Istanbul "HH:MM"e çevrilir (K3, `../../lib/work-time.ts`); cihazın
 * veya sürecin saat dilimi kullanılmaz. Saat sayfanın sunucuda çizildiği
 * andır, tarayıcıda canlı güncellenmez.
 *
 * `timeZone` olduğu gibi gösterilir: yalnız Intl'in saat dilimi olarak kabul
 * ettiği ve kendi adıyla BİREBİR çözdüğü boş olmayan metinse alınır. Baş/son
 * boşluklu, yanlış büyük/küçük harfli ya da Intl'in başka bir ada çevirdiği
 * (takma ad) değer kırpılmaz, düzeltilmez, reddedilir. Değer yoksa sayfa
 * `WORK_TIME_ZONE`'a düşmez — saat dilimini sayfa değil ready ucu söyler.
 *
 * `environment` de olduğu gibi gösterilir: yalnız boş olmayan ve baş/sonunda
 * boşluk taşımayan metinse alınır; kırpılmaz, küçültülmez, çevrilmez. Değer
 * yoksa sayfa `process.env.NODE_ENV`'e ya da başka bir varsayılana düşmez —
 * ortamı sayfa değil ready ucu söyler.
 *
 * `nodeVersion` de olduğu gibi gösterilir: yalnız "24.11.0" gibi boş
 * olmayan RAKAMLAR.RAKAMLAR.RAKAMLAR metniyse alınır. Baştaki "v"
 * ("v24.11.0"), eksik parça ("24.11"), ön sürüm eki ("24.11.0-pre") veya
 * baş/son boşluk taşıyan değer kırpılmaz, düzeltilmez, reddedilir. Değer
 * yoksa sayfa `process.versions.node`'a, `process.version`'a ya da bir
 * sabite düşmez — Node sürümünü sayfa değil ready ucu söyler.
 *
 * `osPlatform` sunucu sürecinin İŞLETİM SİSTEMİ platformudur ("linux" gibi);
 * ekip (platform) kullanıcıları ve oturumlarıyla ilgisi yoktur. O da olduğu
 * gibi gösterilir: yalnız boş olmayan ve baş/sonunda boşluk taşımayan metinse
 * alınır; kırpılmaz, küçültülmez, eşlenmez. Değer yoksa sayfa
 * `process.platform`'a ya da bir sabite düşmez — platformu sayfa değil ready
 * ucu söyler.
 *
 * `arch` sunucu sürecinin İŞLEMCİ MİMARİSİDİR ("arm64", "x64" gibi);
 * `osPlatform`'dan ayrı bir alandır ve onunla aynı kuralla okunur: yalnız boş
 * olmayan ve baş/sonunda boşluk taşımayan metinse alınır; kırpılmaz,
 * küçültülmez, eşlenmez. Değer yoksa sayfa `process.arch`'a ya da bir sabite
 * düşmez — mimariyi sayfa değil ready ucu söyler.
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
  /** Ready gövdesindeki saat dilimi, değiştirilmeden (ör. "Europe/Istanbul"). */
  timeZone?: string;
  /** Ready gövdesindeki ortam, değiştirilmeden (ör. "production"). */
  environment?: string;
  /** Ready gövdesindeki Node sürümü, değiştirilmeden (ör. "24.11.0"). */
  nodeVersion?: string;
  /** Ready gövdesindeki işletim sistemi platformu, değiştirilmeden (ör. "linux"). */
  osPlatform?: string;
  /** Ready gövdesindeki işlemci mimarisi, değiştirilmeden (ör. "arm64"). */
  arch?: string;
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

function readTimeZone(body: object): string | undefined {
  if (!("timeZone" in body)) return undefined;
  const { timeZone } = body;
  if (typeof timeZone !== "string" || timeZone === "") return undefined;
  try {
    // Intl adı büyük/küçük harf duyarsız kabul eder ve takma adı başka bir
    // ada çevirir; yalnız kendi adıyla birebir çözülen değer alınır.
    const resolved = new Intl.DateTimeFormat("en-US", { timeZone }).resolvedOptions().timeZone;
    return resolved === timeZone ? timeZone : undefined;
  } catch {
    // RangeError: Intl bu metni saat dilimi olarak tanımıyor.
    return undefined;
  }
}

function readEnvironment(body: object): string | undefined {
  if (!("environment" in body)) return undefined;
  const { environment } = body;
  if (typeof environment !== "string" || environment === "") return undefined;
  // Kırpılmaz: baş/son boşluklu değer reddedilir.
  return environment.trim() === environment ? environment : undefined;
}

const NODE_VERSION_PATTERN = /^\d+\.\d+\.\d+$/u;

function readNodeVersion(body: object): string | undefined {
  if (!("nodeVersion" in body)) return undefined;
  const { nodeVersion } = body;
  if (typeof nodeVersion !== "string") return undefined;
  // Kırpılmaz, "v" atılmaz: biçime birebir uymayan değer reddedilir.
  return NODE_VERSION_PATTERN.test(nodeVersion) ? nodeVersion : undefined;
}

function readOsPlatform(body: object): string | undefined {
  if (!("osPlatform" in body)) return undefined;
  const { osPlatform } = body;
  if (typeof osPlatform !== "string" || osPlatform === "") return undefined;
  // Kırpılmaz: baş/son boşluklu değer reddedilir.
  return osPlatform.trim() === osPlatform ? osPlatform : undefined;
}

function readArch(body: object): string | undefined {
  if (!("arch" in body)) return undefined;
  const { arch } = body;
  if (typeof arch !== "string" || arch === "") return undefined;
  // Kırpılmaz: baş/son boşluklu değer reddedilir.
  return arch.trim() === arch ? arch : undefined;
}

export async function readReadyVersionInfo(): Promise<ReadyVersionInfo> {
  try {
    const response = readyGet();
    if (response.status !== 200) return {};
    const body: unknown = await response.json();
    if (typeof body !== "object" || body === null) return {};
    return {
      uptimeSeconds: readUptimeSeconds(body),
      serverClock: readServerClock(body),
      timeZone: readTimeZone(body),
      environment: readEnvironment(body),
      nodeVersion: readNodeVersion(body),
      osPlatform: readOsPlatform(body),
      arch: readArch(body),
    };
  } catch {
    return {};
  }
}
