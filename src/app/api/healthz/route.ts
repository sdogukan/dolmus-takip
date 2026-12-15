/**
 * Herkese açık sağlık ucu: oturum İSTEMEZ, isteği (çerez/header) okumaz,
 * DB'ye dokunmaz ve her zaman 200 döner.
 *
 * Gövde tam olarak `{ status: "ok", version, uptimeSeconds }`: `version`
 * derleme anında kök `package.json`'dan alınır (`src/lib/app-version.ts`);
 * `uptimeSeconds` uygulama SÜRECİNİN çalışma süresidir
 * (`Math.floor(process.uptime())`, makinenin değil; `/api/v1/status` ile
 * aynı tanım) ve her çağrıda yeniden hesaplanır. `request_id` veya başka bir
 * alan (ortam, Node sürümü, sunucu saati) gövdeye GİRMEZ; bu yüzden
 * `jsonSuccessResponse` kullanılmaz. Dışarıya açılan bilgiler zaten
 * `/api/v1/status` ile açık olan sürüm metni ve süreç çalışma süresidir.
 *
 * `/api/v1` dışındadır: Caddy'nin `@health` eşleştiricisi yalnız
 * `/api/v1/health` ve `/api/v1/health/*` yollarını kapatır, bu uç son
 * `handle` bloğundan internete açıktır. DB hazırlığı ayrı ve iç uçtur:
 * `../v1/health/ready/route.ts`.
 */
import { APP_VERSION } from "../../../lib/app-version";
import { NextResponse } from "next/server";

export function GET(): Response {
  return NextResponse.json(
    {
      status: "ok",
      version: APP_VERSION,
      uptimeSeconds: Math.floor(process.uptime()),
    },
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "private, no-store",
      },
    },
  );
}
