/**
 * Herkese açık canlılık ucu: oturum İSTEMEZ, isteği okumaz, DB'ye dokunmaz
 * ve her zaman 200 döner. Gövde tam olarak `{ pong: true, time }`: `time`
 * sunucu saatinin UTC ISO 8601 metnidir (`new Date().toISOString()`,
 * milisaniyeli ve `Z` son ekli; `/api/v1/status` `serverTime` ile aynı
 * üretim) ve her çağrıda yeniden hesaplanır. `request_id` veya başka bir
 * alan gövdeye GİRMEZ; bu yüzden `jsonSuccessResponse` kullanılmaz.
 *
 * `/api/v1` dışındadır (`../healthz/route.ts` ve `../version/route.ts` ile
 * aynı yerleşim).
 */
import { NextResponse } from "next/server";

/** Her yanıtta aynı başlıklar; `NextResponse.json` bunları yeni bir `Headers` nesnesine kopyalar. */
const PING_HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "private, no-store",
} as const;

/** Yanıt gövdesi; `time` her çağrıda yeniden okunur, modül yüklenirken sabitlenmez. */
function createPingBody(): { pong: true; time: string } {
  return { pong: true, time: new Date().toISOString() };
}

export function GET(): Response {
  return NextResponse.json(createPingBody(), { status: 200, headers: PING_HEADERS });
}
