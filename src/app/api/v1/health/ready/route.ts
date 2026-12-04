/**
 * Readiness kontrolü: DB açılabiliyor, migration'lar uygulanmış ve küçük bir
 * uygulama tablosu okunabiliyor mu?
 *
 * 200 gövdesi
 * `{ status: "ok", version, uptimeSeconds, serverTime, timeZone, environment,
 * nodeVersion, osPlatform, arch }`:
 * `version` derleme anında kök `package.json`'dan alınır
 * (`src/lib/app-version.ts`); `uptimeSeconds` uygulama SÜRECİNİN çalışma
 * süresidir (`Math.floor(process.uptime())`, makinenin değil); `serverTime`
 * UTC ISO 8601'dir (`new Date().toISOString()`, Europe/Istanbul'a çevirmek
 * tüketen sayfanın işidir). `timeZone` uygulamanın iş saat dilimi sabitidir
 * (K3, `WORK_TIME_ZONE` — `src/lib/work-time.ts`); makinenin/sürecin saat
 * dilimi (`process.env.TZ`, `Intl…resolvedOptions()`) OKUNMAZ, systemd
 * birimi TZ vermediğinden onlar UTC derdi. `environment` istek anında okunan
 * `process.env.NODE_ENV`'in değiştirilmemiş değeridir; başka hiçbir ortam
 * değişkeni okunmaz ve tanımsızsa varsayılan uydurulmaz (alan gövdeye
 * girmez). Next derlemesi bu ifadeyi derleme anında gömer ve standalone
 * `server.js` NODE_ENV'i "production" yapar; derlenmiş kurulum "production"
 * döner. `nodeVersion` istek anında çalışan sürecin `process.versions.node`
 * değeridir ("24.11.0" gibi, baştaki "v" YOK — `process.version` değil);
 * ortam değişkeni (ör. `NODE_VERSION`) veya makinedeki başka bir Node
 * okunmaz, `process.versions`'ın başka hiçbir girdisi gövdeye girmez.
 * `osPlatform` çalışan sürecin İŞLETİM SİSTEMİ platformudur: istek anında
 * okunan `process.platform`'un değiştirilmemiş değeri ("linux" gibi). Ekip
 * (platform) oturumlarıyla ilgisi yoktur. Ortam değişkeni (ör. `PLATFORM`,
 * `OSTYPE`) veya `os` modülü (`os.platform()`/`os.type()`) okunmaz, sabit
 * yazılmaz. `arch` çalışan sürecin İŞLEMCİ MİMARİSİDİR: istek anında okunan
 * `process.arch`'ın değiştirilmemiş değeri ("arm64", "x64" gibi);
 * `osPlatform`'dan ayrı bir alandır. Ortam değişkeni (ör. `HOSTTYPE`,
 * `PROCESSOR_ARCHITECTURE`) veya `os.arch()` okunmaz, sabit yazılmaz.
 * `uptimeSeconds`, `serverTime`, `environment`, `nodeVersion`, `osPlatform`
 * ve `arch` yalnız başarılı DB okumasından sonra hesaplanır. 503 gövdesi ne
 * sürüm ne çalışma süresi ne sunucu saati ne saat dilimi ne ortam ne Node
 * sürümü ne işletim sistemi platformu ne işlemci mimarisi taşır.
 *
 * `../live/route.ts` DB'ye dokunmaz; bu uç yalnız localhost'a açık (Caddy
 * `/api/v1/health/*` yolunu dışarıya 404 verir) sistem sağlık denetiminin
 * DB hazırlığını sorduğu ayrı uçtur.
 * `PRAGMA integrity_check` veya tam tarama YAPMAZ: tek, sınırlı bir okuma.
 *
 * Okuma HAM istemciden (`db.$client`) ve bağlı değer OLMADAN yapılır:
 * Drizzle sorgu hatası SQL'i ve parametreleri mesajında taşıdığından, log
 * satırına yalnız hata sınıfı adı ve (varsa) SQLite kodu yazılır.
 */
import { APP_VERSION } from "../../../../../lib/app-version";
import { WORK_TIME_ZONE } from "../../../../../lib/work-time";
import { getAppDb } from "../../../../../server/data/app-db";
import {
  generateRequestId,
  jsonErrorResponse,
} from "../../../../../server/http/errors";
import { NextResponse } from "next/server";

function describeFailure(error: unknown): string {
  const name = error instanceof Error ? error.name : typeof error;
  const code =
    error instanceof Error && "code" in error && typeof error.code === "string"
      ? error.code
      : undefined;
  return code ? `${name} (${code})` : name;
}

export function GET(): Response {
  const requestId = generateRequestId();
  try {
    const db = getAppDb();
    db.$client.prepare("SELECT 1 FROM businesses LIMIT 1").get();
    return NextResponse.json(
      {
        status: "ok",
        version: APP_VERSION,
        uptimeSeconds: Math.floor(process.uptime()),
        serverTime: new Date().toISOString(),
        timeZone: WORK_TIME_ZONE,
        environment: process.env.NODE_ENV,
        nodeVersion: process.versions.node,
        osPlatform: process.platform,
        arch: process.arch,
      },
      { status: 200, headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    const response = jsonErrorResponse(
      503,
      "SERVICE_UNAVAILABLE",
      "Sunucu şu anda hazır değil. Az sonra tekrar deneyin.",
      { requestId },
    );
    // Ayrıntı (yol/SQL/migration sayısı) istemciye DÖNMEZ; yalnız sunucu logu.
    console.error(
      `[health/ready] veritabanı hazır değil (request_id=${requestId}): ${describeFailure(error)}`,
    );
    return response;
  }
}
