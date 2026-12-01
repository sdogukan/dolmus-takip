/**
 * Herkese açık sistem özeti: oturum İSTEMEZ, çerez/header okumaz ve her
 * zaman 200 döner. Caddy `/api/v1/health/*` yolunu dışarıya 404 verirken bu
 * uç son `handle` bloğundan internete açıktır.
 *
 * Gövde `{ version, uptimeSeconds, serverTime, database, request_id }`:
 * `version` derleme anında kök `package.json`'dan alınır
 * (`src/lib/app-version.ts`); `uptimeSeconds` uygulama SÜRECİNİN çalışma
 * süresidir (`Math.floor(process.uptime())`, makinenin değil); `serverTime`
 * UTC ISO 8601'dir (Europe/Istanbul'a çevirmek tüketen sayfanın işidir).
 *
 * `database` yalnız `getAppDb()` ve tek, sınırlı bir okuma hata
 * fırlatmadıysa `true` olur; sonuç önbelleğe ALINMAZ (`getAppDb()` açılış
 * hatasını da önbelleğe almaz), DB düzelince sonraki çağrı `true` döner.
 * Okuma `../health/ready/route.ts` ile aynıdır: HAM istemciden (`db.$client`)
 * ve bağlı değer OLMADAN, çünkü Drizzle sorgu hatası SQL'i ve parametreleri
 * mesajında taşır. Hata ayrıntısı (yol/SQL/hata sınıfı) gövdeye GİRMEZ;
 * sunucu loguna yalnız hata sınıfı adı ve (varsa) SQLite kodu yazılır.
 */
import { APP_VERSION } from "../../../../lib/app-version";
import { getAppDb } from "../../../../server/data/app-db";
import {
  generateRequestId,
  jsonSuccessResponse,
} from "../../../../server/http/errors";

function describeFailure(error: unknown): string {
  const name = error instanceof Error ? error.name : typeof error;
  const code =
    error instanceof Error && "code" in error && typeof error.code === "string"
      ? error.code
      : undefined;
  return code ? `${name} (${code})` : name;
}

function probeDatabase(requestId: string): boolean {
  try {
    const db = getAppDb();
    db.$client.prepare("SELECT 1 FROM businesses LIMIT 1").get();
    return true;
  } catch (error) {
    console.error(
      `[status] veritabanı erişilemiyor (request_id=${requestId}): ${describeFailure(error)}`,
    );
    return false;
  }
}

export function GET(): Response {
  const requestId = generateRequestId();
  const database = probeDatabase(requestId);
  return jsonSuccessResponse(
    200,
    {
      version: APP_VERSION,
      uptimeSeconds: Math.floor(process.uptime()),
      serverTime: new Date().toISOString(),
      database,
    },
    { requestId },
  );
}
