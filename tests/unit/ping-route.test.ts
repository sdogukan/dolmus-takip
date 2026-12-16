import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as pingRoute } from "../../src/app/api/ping/route";

/**
 * Route'un DB/oturum koduna dokunmadığının kanıtı: bu modüller çağrılırsa
 * hata fırlatır ve çağrıları sayılır. Gerçek SQLite bağlantısı açılmaz.
 */
const touched = vi.hoisted(() => {
  const fail = (name: string) => () => {
    throw new Error(`${name} must not be called by /api/ping`);
  };
  return {
    getAppDb: vi.fn(fail("getAppDb")),
    resolveSession: vi.fn(fail("resolveSession")),
    cookies: vi.fn(fail("cookies")),
    headers: vi.fn(fail("headers")),
  };
});

vi.mock("../../src/server/data/app-db", () => ({
  getAppDb: touched.getAppDb,
  resetAppDbForTests: vi.fn(),
}));
vi.mock("../../src/server/usecases/session/resolve-session", () => ({
  resolveSession: touched.resolveSession,
}));
vi.mock("next/headers", () => ({
  cookies: touched.cookies,
  headers: touched.headers,
}));

const ROUTE_FILE = path.join(process.cwd(), "src/app/api/ping/route.ts");

/** Sabitlenen sistem saatleri; ikincisi ilkinden ileridedir. */
const FIRST_INSTANT = new Date("2026-12-16T20:00:00.000Z");
const SECOND_INSTANT = new Date("2026-12-16T20:00:01.250Z");

/** `Date.prototype.toISOString` çıktısı: milisaniyeli, `Z` son ekli UTC. */
const UTC_ISO_8601 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

/**
 * GET /api/ping — herkese açık, oturumsuz, DB'siz canlılık ucu. Gövde tam
 * olarak `{pong: true, time}`; `request_id` veya başka alan taşımaz. `time` =
 * `new Date().toISOString()`, her çağrıda.
 */
describe("GET /api/ping", () => {
  let dir: string;
  let dbPath: string;
  const originalDbPath = process.env.DOLMUS_DB_PATH;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "dolmus-takip-ping-"));
    dbPath = path.join(dir, "missing.sqlite");
    process.env.DOLMUS_DB_PATH = dbPath;
    vi.clearAllMocks();
    // Yalnız Date taklit edilir; Response gövdesini okuyan zamanlayıcılar gerçek kalır.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(FIRST_INSTANT);
  });

  afterEach(() => {
    // Sahte saat aynı unit projesindeki sonraki testlere sızmasın.
    vi.useRealTimers();
    if (originalDbPath === undefined) delete process.env.DOLMUS_DB_PATH;
    else process.env.DOLMUS_DB_PATH = originalDbPath;
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("200 ve tam olarak {pong: true, time} döner (request_id yok)", async () => {
    const response = pingRoute();

    expect(response.status).toBe(200);
    const body: unknown = await response.json();
    expect(body).toStrictEqual({
      pong: true,
      time: FIRST_INSTANT.toISOString(),
    });
    expect(Object.keys(body as object).sort()).toEqual(["pong", "time"]);
  });

  it("time sabitlenmiş sistem saatinin toISOString() değeridir: Z ile biten UTC ISO 8601", async () => {
    const body = (await pingRoute().json()) as { time: unknown };

    expect(body.time).toBe("2026-12-16T20:00:00.000Z");
    expect(body.time).toMatch(UTC_ISO_8601);
    expect(new Date(body.time as string).getTime()).toBe(FIRST_INSTANT.getTime());
  });

  it("time her çağrıda yeniden hesaplanır (modül yüklenirken sabitlenmez)", async () => {
    const first = (await pingRoute().json()) as { time: unknown };
    vi.setSystemTime(SECOND_INSTANT);
    const second = (await pingRoute().json()) as { time: unknown };

    expect(first.time).toBe("2026-12-16T20:00:00.000Z");
    expect(second.time).toBe("2026-12-16T20:00:01.250Z");
    expect(second.time).not.toBe(first.time);
  });

  it("taklitsiz saatte time gerçek çağrı anını taşır", async () => {
    vi.useRealTimers();

    const before = Date.now();
    const body = (await pingRoute().json()) as { time: unknown };
    const after = Date.now();

    expect(body.time).toMatch(UTC_ISO_8601);
    const time = new Date(body.time as string).getTime();
    expect(time).toBeGreaterThanOrEqual(before);
    expect(time).toBeLessThanOrEqual(after);
  });

  it("JSON içerik tipi ve Cache-Control 'private, no-store' taşır, Set-Cookie taşımaz", () => {
    const response = pingRoute();

    expect(response.headers.get("content-type")).toMatch(/^application\/json/);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it("DB ve oturum koduna dokunmaz; DB dosyası yokken 200 döner ve dosya oluşmaz", async () => {
    const response = pingRoute();

    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({
      pong: true,
      time: FIRST_INSTANT.toISOString(),
    });
    expect(touched.getAppDb).not.toHaveBeenCalled();
    expect(touched.resolveSession).not.toHaveBeenCalled();
    expect(touched.cookies).not.toHaveBeenCalled();
    expect(touched.headers).not.toHaveBeenCalled();
    expect(fs.existsSync(dbPath)).toBe(false);
  });

  it("istek argümanı almaz; isteği (çerezi) okuyamaz", () => {
    expect(pingRoute.length).toBe(0);
  });

  it("DB, oturum, auth veya HTTP zarf katmanından hiçbir şey import etmez", () => {
    const source = fs.readFileSync(ROUTE_FILE, "utf8");
    const specifiers = [
      ...source.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g),
    ].map((match) => match[1]);

    expect(specifiers).toEqual(["next/server"]);
    for (const specifier of specifiers) {
      expect(specifier).not.toMatch(
        /server\/(data|auth|http)(\/|$)|server\/usecases\/session(\/|$)|^next\/headers$/,
      );
    }
  });

  it("dosya başı açıklaması yeni gövdeyi anlatır ve gövdeyi sabit saymaz", () => {
    const source = fs.readFileSync(ROUTE_FILE, "utf8");
    const header = source.slice(0, source.indexOf("*/"));

    expect(header).toContain("`{ pong: true, time }`");
    expect(header).toContain("toISOString()");
    expect(header).not.toMatch(/gövde sabittir/);
  });
});
