import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as versionRoute } from "../../src/app/api/version/route";

/**
 * Route'un DB/oturum koduna dokunmadığının kanıtı: bu modüller çağrılırsa
 * hata fırlatır ve çağrıları sayılır. Gerçek SQLite bağlantısı açılmaz.
 */
const touched = vi.hoisted(() => {
  const fail = (name: string) => () => {
    throw new Error(`${name} must not be called by /api/version`);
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

const ROUTE_FILE = path.join(process.cwd(), "src/app/api/version/route.ts");

/** Beklenen sürüm, route'tan bağımsız olarak kök `package.json`'dan okunur. */
const PACKAGE_VERSION: unknown = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8"),
).version;

/**
 * GET /api/version — herkese açık, oturumsuz, DB'siz sürüm ucu. Gövde tam
 * olarak `{version}`; `request_id` veya başka alan taşımaz.
 */
describe("GET /api/version", () => {
  let dir: string;
  let dbPath: string;
  const originalDbPath = process.env.DOLMUS_DB_PATH;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "dolmus-takip-version-"));
    dbPath = path.join(dir, "missing.sqlite");
    process.env.DOLMUS_DB_PATH = dbPath;
    vi.clearAllMocks();
  });

  afterEach(() => {
    if (originalDbPath === undefined) delete process.env.DOLMUS_DB_PATH;
    else process.env.DOLMUS_DB_PATH = originalDbPath;
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("200 ve tam olarak {version} döner (request_id veya başka alan yok)", async () => {
    const response = versionRoute();

    expect(response.status).toBe(200);
    const body: unknown = await response.json();
    expect(body).toStrictEqual({ version: PACKAGE_VERSION });
    expect(Object.keys(body as object)).toEqual(["version"]);
  });

  it("version kök package.json'ın version alanına eşittir", async () => {
    expect(typeof PACKAGE_VERSION).toBe("string");
    expect((PACKAGE_VERSION as string).length).toBeGreaterThan(0);

    const body = (await versionRoute().json()) as { version: unknown };

    expect(body.version).toBe(PACKAGE_VERSION);
  });

  it("JSON içerik tipi ve Cache-Control 'private, no-store' taşır, Set-Cookie taşımaz", () => {
    const response = versionRoute();

    expect(response.headers.get("content-type")).toMatch(/^application\/json/);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it("yanıt önbelleğe alınmaz: her çağrıda Cache-Control tam olarak 'private, no-store'; public, max-age, s-maxage içermez", () => {
    // Direktif ADLARI karşılaştırılır: alt dize araması `s-maxage` ile
    // `max-age`'i karıştırır ve sıra/ek direktif farkında yanılır.
    const directiveNames = (value: string): string[] =>
      value
        .split(",")
        .map((directive) => (directive.split("=")[0] ?? "").trim().toLowerCase());

    const first = versionRoute().headers.get("cache-control");
    const second = versionRoute().headers.get("cache-control");

    expect(first).toBe("private, no-store");
    expect(second).toBe("private, no-store");
    for (const value of [first, second]) {
      const names = directiveNames(value as string);
      expect(names).toContain("no-store");
      expect(names).not.toContain("public");
      expect(names).not.toContain("max-age");
      expect(names).not.toContain("s-maxage");
    }
  });

  it("DB ve oturum koduna dokunmaz; DB dosyası yokken 200 döner ve dosya oluşmaz", async () => {
    const response = versionRoute();

    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({ version: PACKAGE_VERSION });
    expect(touched.getAppDb).not.toHaveBeenCalled();
    expect(touched.resolveSession).not.toHaveBeenCalled();
    expect(touched.cookies).not.toHaveBeenCalled();
    expect(touched.headers).not.toHaveBeenCalled();
    expect(fs.existsSync(dbPath)).toBe(false);
  });

  it("istek argümanı almaz; isteği (çerezi, header'ı) okuyamaz", () => {
    expect(versionRoute.length).toBe(0);
  });

  it("yalnız next/server ve app-version modülünü import eder", () => {
    const source = fs.readFileSync(ROUTE_FILE, "utf8");
    const specifiers = [
      ...source.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g),
    ].map((match) => match[1]);

    expect(specifiers.sort()).toEqual(["../../../lib/app-version", "next/server"]);
    for (const specifier of specifiers) {
      expect(specifier).not.toMatch(
        /server\/(data|auth|http)(\/|$)|server\/usecases\/session(\/|$)|^next\/headers$/,
      );
    }
  });
});
