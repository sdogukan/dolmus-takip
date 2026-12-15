/**
 * Herkese açık sürüm ucu: oturum İSTEMEZ, isteği (çerez/header) okumaz,
 * DB'ye dokunmaz ve her zaman 200 döner.
 *
 * Gövde tam olarak `{ version }`: `version` derleme anında kök
 * `package.json`'dan alınır (`src/lib/app-version.ts`). `request_id` veya
 * başka bir alan gövdeye GİRMEZ; bu yüzden `jsonSuccessResponse` kullanılmaz.
 *
 * `/api/v1` dışındadır (`../healthz/route.ts` ile aynı yerleşim): Caddy'nin
 * `@health` eşleştiricisi yalnız `/api/v1/health` ve `/api/v1/health/*`
 * yollarını kapatır, bu uç son `handle` bloğundan internete açıktır.
 */
import { APP_VERSION } from "../../../lib/app-version";
import { NextResponse } from "next/server";

export function GET(): Response {
  return NextResponse.json(
    { version: APP_VERSION },
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "private, no-store",
      },
    },
  );
}
