import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from "vitest";
import { GET as healthzRoute } from "../../src/app/api/healthz/route";

/**
 * Route'un DB/oturum koduna dokunmadığının kanıtı: bu modüller çağrılırsa
 * hata fırlatır ve çağrıları sayılır. Gerçek SQLite bağlantısı açılmaz.
 */
const touched = vi.hoisted(() => {
  const fail = (name: string) => () => {
    throw new Error(`${name} must not be called by /api/healthz`);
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

const ROUTE_FILE = path.join(process.cwd(), "src/app/api/healthz/route.ts");

/** Beklenen sürüm, route'tan bağımsız olarak kök `package.json`'dan okunur. */
const PACKAGE_VERSION: unknown = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8"),
).version;

/**
 * GET /api/healthz — herkese açık, oturumsuz, DB'siz sağlık ucu. Gövde tam
 * olarak `{status, version, uptimeSeconds}`; `request_id` veya başka alan
 * taşımaz. `uptimeSeconds` = `Math.floor(process.uptime())`, her çağrıda.
 */
describe("GET /api/healthz", () => {
  let dir: string;
  let dbPath: string;
  const originalDbPath = process.env.DOLMUS_DB_PATH;
  let uptimeSpy: MockInstance<typeof process.uptime> | undefined;

  /** `process.uptime`'ı sırayla verilen değerlerle taklit eder; afterEach geri alır. */
  const mockUptime = (
    ...values: number[]
  ): MockInstance<typeof process.uptime> => {
    const spy = vi.spyOn(process, "uptime");
    for (const value of values) spy.mockReturnValueOnce(value);
    uptimeSpy = spy;
    return spy;
  };

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "dolmus-takip-healthz-"));
    dbPath = path.join(dir, "missing.sqlite");
    process.env.DOLMUS_DB_PATH = dbPath;
    vi.clearAllMocks();
  });

  afterEach(() => {
    // vi.clearAllMocks spy'ı geri almaz; taklit edilen süre sonraki teste sızmasın.
    uptimeSpy?.mockRestore();
    uptimeSpy = undefined;
    if (originalDbPath === undefined) delete process.env.DOLMUS_DB_PATH;
    else process.env.DOLMUS_DB_PATH = originalDbPath;
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("200 ve tam olarak {status:'ok', version, uptimeSeconds} döner (request_id yok)", async () => {
    mockUptime(3725.9);

    const response = healthzRoute();

    expect(response.status).toBe(200);
    const body: unknown = await response.json();
    expect(body).toStrictEqual({
      status: "ok",
      version: PACKAGE_VERSION,
      uptimeSeconds: 3725,
    });
    expect(Object.keys(body as object).sort()).toEqual([
      "status",
      "uptimeSeconds",
      "version",
    ]);
  });

  it("uptimeSeconds süreç çalışma süresinin aşağı yuvarlanmış tam sayısıdır", async () => {
    const spy = mockUptime(3725.9, 0.4, 59.999);

    const values: unknown[] = [];
    for (let call = 0; call < 3; call += 1) {
      const body = (await healthzRoute().json()) as { uptimeSeconds: unknown };
      values.push(body.uptimeSeconds);
    }

    expect(values).toEqual([3725, 0, 59]);
    expect(spy).toHaveBeenCalledTimes(3);
  });

  it("uptimeSeconds her çağrıda yeniden hesaplanır (modül yüklenirken sabitlenmez)", async () => {
    const spy = mockUptime(10.5, 12.7);

    const first = (await healthzRoute().json()) as { uptimeSeconds: unknown };
    const second = (await healthzRoute().json()) as { uptimeSeconds: unknown };

    expect(first.uptimeSeconds).toBe(10);
    expect(second.uptimeSeconds).toBe(12);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("taklitsiz uptimeSeconds negatif olmayan bir tam sayıdır ve gerçek süreç süresiyle uyumludur", async () => {
    expect(vi.isMockFunction(process.uptime)).toBe(false);

    const before = Math.floor(process.uptime());
    const body = (await healthzRoute().json()) as { uptimeSeconds: unknown };
    const after = Math.floor(process.uptime());

    expect(typeof body.uptimeSeconds).toBe("number");
    expect(Number.isInteger(body.uptimeSeconds)).toBe(true);
    expect(body.uptimeSeconds).toBeGreaterThanOrEqual(0);
    expect(body.uptimeSeconds).toBeGreaterThanOrEqual(before);
    expect(body.uptimeSeconds).toBeLessThanOrEqual(after);
  });

  it("version kök package.json'ın version alanına eşittir", async () => {
    expect(typeof PACKAGE_VERSION).toBe("string");
    expect((PACKAGE_VERSION as string).length).toBeGreaterThan(0);

    const body = (await healthzRoute().json()) as { version: unknown };

    expect(body.version).toBe(PACKAGE_VERSION);
  });

  it("JSON içerik tipi ve Cache-Control 'private, no-store' taşır, Set-Cookie taşımaz", () => {
    const response = healthzRoute();

    expect(response.headers.get("content-type")).toMatch(/^application\/json/);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it("yanıt önbelleğe alınmaz: Cache-Control no-store içerir; public, max-age, s-maxage içermez ve iki ardışık çağrıda aynıdır", () => {
    // Direktif ADLARI karşılaştırılır: alt dize araması `s-maxage` ile
    // `max-age`'i karıştırır ve sıra/ek direktif farkında yanılır.
    const directiveNames = (value: string): string[] =>
      value
        .split(",")
        .map((directive) => (directive.split("=")[0] ?? "").trim().toLowerCase());

    const first = healthzRoute().headers.get("cache-control");
    const second = healthzRoute().headers.get("cache-control");

    expect(first).toEqual(expect.any(String));
    expect(second).toBe(first);
    for (const value of [first, second]) {
      const names = directiveNames(value as string);
      expect(names).toContain("no-store");
      expect(names).not.toContain("public");
      expect(names).not.toContain("max-age");
      expect(names).not.toContain("s-maxage");
    }
  });

  it("DB ve oturum koduna dokunmaz; DB dosyası yokken 200 döner ve dosya oluşmaz", async () => {
    mockUptime(42.5);

    const response = healthzRoute();

    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({
      status: "ok",
      version: PACKAGE_VERSION,
      uptimeSeconds: 42,
    });
    expect(touched.getAppDb).not.toHaveBeenCalled();
    expect(touched.resolveSession).not.toHaveBeenCalled();
    expect(touched.cookies).not.toHaveBeenCalled();
    expect(touched.headers).not.toHaveBeenCalled();
    expect(fs.existsSync(dbPath)).toBe(false);
  });

  it("istek argümanı almaz; isteği (çerezi) okuyamaz", () => {
    expect(healthzRoute.length).toBe(0);
  });

  it("DB, oturum, auth veya HTTP zarf katmanından hiçbir şey import etmez", () => {
    const source = fs.readFileSync(ROUTE_FILE, "utf8");
    const specifiers = [
      ...source.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g),
    ].map((match) => match[1]);

    expect(specifiers.length).toBeGreaterThan(0);
    for (const specifier of specifiers) {
      expect(specifier).not.toMatch(
        /server\/(data|auth|http)(\/|$)|server\/usecases\/session(\/|$)|^next\/headers$/,
      );
    }
  });
});
