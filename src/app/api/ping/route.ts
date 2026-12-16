/**
 * Herkese açık canlılık ucu: oturum İSTEMEZ, isteği okumaz, DB'ye dokunmaz
 * ve her zaman 200 döner. Gövde tam olarak `{ pong: true }`.
 *
 * `/api/v1` dışındadır (`../healthz/route.ts` ve `../version/route.ts` ile
 * aynı yerleşim).
 *
 * Not: gövde sabittir; istemciler yalnız HTTP durumuna bakmalıdır.
 */
import { NextResponse } from "next/server";

export function GET(): Response {
  return NextResponse.json(
    { pong: true },
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "private, no-store",
      },
    },
  );
}
