import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as liveRoute } from "../../src/app/api/v1/health/live/route";
import { GET as readyRoute } from "../../src/app/api/v1/health/ready/route";
import { WORK_TIME_ZONE } from "../../src/lib/work-time";
import { getAppDb, resetAppDbForTests } from "../../src/server/data/app-db";
import { createDb, openDatabaseConnection } from "../../src/server/data/db";

/** Beklenen sürüm, route'tan bağımsız olarak kök `package.json`'dan okunur. */
const PACKAGE_VERSION: unknown = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8"),
).version;

const FIXED_NOW = new Date("2026-12-01T18:30:45.123Z");
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

/**
 * GET /api/v1/health/ready — gerçek geçici SQLite dosyası.
 * 503 gövdesi yol/SQL/migration ayrıntısı, sürüm, çalışma süresi, sunucu
 * saati, saat dilimi ve ortam taşımaz; live DB'ye dokunmaz. NODE_ENV
 * (Vitest'te "test") her testte `vi.stubEnv` ile sabitlenir ve geri alınır.
 */
describe("GET /api/v1/health/ready", () => {
  let dir: string;
  let dbPath: string;
  const originalDbPath = process.env.DOLMUS_DB_PATH;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "dolmus-takip-health-ready-"));
    dbPath = path.join(dir, "app.sqlite");
    process.env.DOLMUS_DB_PATH = dbPath;
    resetAppDbForTests();
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
    errorSpy.mockRestore();
    resetAppDbForTests();
    if (originalDbPath === undefined) delete process.env.DOLMUS_DB_PATH;
    else process.env.DOLMUS_DB_PATH = originalDbPath;
    fs.rmSync(dir, { recursive: true, force: true });
  });

  function migrateDb(): void {
    const sqlite = openDatabaseConnection(dbPath, { createIfMissing: true });
    migrate(createDb(sqlite), {
      migrationsFolder: path.join(process.cwd(), "drizzle"),
    });
    sqlite.close();
  }

  async function expectUnavailable(response: Response): Promise<void> {
    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    const text = await response.text();
    const body = JSON.parse(text);
    expect(body.error).toEqual({
      code: "SERVICE_UNAVAILABLE",
      message: "Sunucu şu anda hazır değil. Az sonra tekrar deneyin.",
    });
    expect(typeof body.request_id).toBe("string");
    expect(body).not.toHaveProperty("version");
    expect(body).not.toHaveProperty("uptimeSeconds");
    expect(body).not.toHaveProperty("serverTime");
    expect(body).not.toHaveProperty("timeZone");
    expect(body).not.toHaveProperty("environment");
    expect(text).not.toContain("Europe/Istanbul");
    expect(text).not.toContain(dir);
    expect(text).not.toContain("app.sqlite");
    expect(text.toLowerCase()).not.toContain("select");
    expect(text.toLowerCase()).not.toContain("migration");
    // Sunucu logu: tek satır, aynı request_id, yol/SQL yok.
    expect(errorSpy).toHaveBeenCalledTimes(1);
    const logged = String(errorSpy.mock.calls[0]?.[0]);
    expect(logged).toContain(`request_id=${body.request_id}`);
    expect(logged).not.toContain(dir);
    expect(logged.toLowerCase()).not.toContain("select");
  }

  it("migrate edilmiş DB'de 200 {status:'ok', version, uptimeSeconds, serverTime, timeZone, environment} döner (sürüm package.json'dan, süre süreçten, saat UTC, saat dilimi Europe/Istanbul, ortam NODE_ENV'den)", async () => {
    migrateDb();
    vi.stubEnv("NODE_ENV", "production");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(FIXED_NOW);
    const uptimeSpy = vi.spyOn(process, "uptime").mockReturnValue(3725.9);
    try {
      const response = readyRoute();
      expect(response.status).toBe(200);
      expect(response.headers.get("Cache-Control")).toBe("private, no-store");
      expect(typeof PACKAGE_VERSION).toBe("string");
      // Kesir aşağı yuvarlanır: 3725.9 → 3725 (yukarı yuvarlama 3726 verirdi).
      expect(await response.json()).toEqual({
        status: "ok",
        version: PACKAGE_VERSION,
        uptimeSeconds: 3725,
        serverTime: "2026-12-01T18:30:45.123Z",
        timeZone: "Europe/Istanbul",
        environment: "production",
      });
      expect(uptimeSpy).toHaveBeenCalled();
    } finally {
      uptimeSpy.mockRestore();
    }
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("200 gövdesindeki uptimeSeconds gerçek süreç çalışma süresinden alınan negatif olmayan tam sayıdır", async () => {
    migrateDb();
    const before = Math.floor(process.uptime());
    const body = await readyRoute().json();
    const after = Math.floor(process.uptime());
    expect(Number.isInteger(body.uptimeSeconds)).toBe(true);
    expect(body.uptimeSeconds).toBeGreaterThanOrEqual(before);
    expect(body.uptimeSeconds).toBeLessThanOrEqual(after);
  });

  it("200 gövdesindeki serverTime çağrı penceresi içindeki gerçek saattir ve UTC ISO 8601 biçimindedir", async () => {
    migrateDb();
    const startedAt = Date.now();
    const body = await readyRoute().json();
    const finishedAt = Date.now();
    expect(body.serverTime).toMatch(ISO_UTC);
    const serverMs = Date.parse(body.serverTime);
    expect(new Date(serverMs).toISOString()).toBe(body.serverTime);
    expect(serverMs).toBeGreaterThanOrEqual(startedAt);
    expect(serverMs).toBeLessThanOrEqual(finishedAt);
  });

  it("süreç saat dilimi UTC iken de timeZone Europe/Istanbul'dur (makine/süreç saat dilimi okunmaz)", async () => {
    migrateDb();
    const originalTz = process.env.TZ;
    process.env.TZ = "UTC";
    try {
      // Önkoşul: süreç gerçekten UTC'de; resolvedOptions okuyan bir uç "UTC" derdi.
      expect(new Intl.DateTimeFormat().resolvedOptions().timeZone).toBe("UTC");
      const response = readyRoute();
      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body.timeZone).toBe("Europe/Istanbul");
      expect(body.timeZone).toBe(WORK_TIME_ZONE);
    } finally {
      if (originalTz === undefined) delete process.env.TZ;
      else process.env.TZ = originalTz;
    }
  });

  it("environment istek anındaki NODE_ENV değeridir ve değiştirilmeden döner (kırpılmaz, küçültülmez, eşlenmez)", async () => {
    migrateDb();
    for (const value of ["production", "development", "test", " Staging "]) {
      vi.stubEnv("NODE_ENV", value);
      const response = readyRoute();
      expect(response.status, value).toBe(200);
      expect((await response.json()).environment, value).toBe(value);
    }
  });

  it("NODE_ENV tanımsızken environment alanı gövdeye girmez (varsayılan uydurulmaz)", async () => {
    migrateDb();
    vi.stubEnv("NODE_ENV", undefined);
    expect(process.env.NODE_ENV).toBeUndefined();
    const response = readyRoute();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).not.toHaveProperty("environment");
    expect(Object.keys(body).sort()).toEqual(
      ["serverTime", "status", "timeZone", "uptimeSeconds", "version"],
    );
  });

  it("200 gövdesine NODE_ENV dışında hiçbir ortam değişkeni girmez", async () => {
    migrateDb();
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("APP_ORIGIN", "https://ready-canary.example");
    vi.stubEnv("DOLMUS_READY_CANARY", "ready-canary-secret");
    const text = await readyRoute().text();
    expect(Object.keys(JSON.parse(text)).sort()).toEqual(
      ["environment", "serverTime", "status", "timeZone", "uptimeSeconds", "version"],
    );
    expect(text).not.toContain("ready-canary");
    expect(text).not.toContain(dir);
  });

  it("DB hazır değilken 503 gövdesi NODE_ENV değerini taşımaz", async () => {
    vi.stubEnv("NODE_ENV", "ready-env-canary");
    const response = readyRoute();
    const text = await response.clone().text();
    expect(text).not.toContain("ready-env-canary");
    await expectUnavailable(response);
    expect(String(errorSpy.mock.calls[0]?.[0])).not.toContain("ready-env-canary");
  });

  it("serverTime ancak sınırlı DB okuması başarıyla döndükten sonra hesaplanır", async () => {
    migrateDb();
    const client = getAppDb().$client;
    const realPrepare = client.prepare.bind(client);
    let getSpy: ReturnType<typeof vi.spyOn> | undefined;
    const prepareSpy = vi.spyOn(client, "prepare").mockImplementation(((source: string) => {
      const statement = realPrepare(source);
      getSpy = vi.spyOn(statement, "get");
      return statement;
    }) as typeof client.prepare);
    const isoSpy = vi.spyOn(Date.prototype, "toISOString");
    try {
      const response = readyRoute();
      expect(response.status).toBe(200);
      expect(prepareSpy).toHaveBeenCalledTimes(1);
      expect(getSpy).toHaveBeenCalledTimes(1);
      expect(isoSpy).toHaveBeenCalledTimes(1);
      expect(isoSpy.mock.invocationCallOrder[0]).toBeGreaterThan(
        getSpy!.mock.invocationCallOrder[0]!,
      );
    } finally {
      isoSpy.mockRestore();
      prepareSpy.mockRestore();
    }
  });

  it("DB hazır değilken process.uptime ve sunucu saati okunmaz; 503 gövdesi çalışma süresi, serverTime ve timeZone taşımaz", async () => {
    const uptimeSpy = vi.spyOn(process, "uptime");
    const isoSpy = vi.spyOn(Date.prototype, "toISOString");
    try {
      await expectUnavailable(readyRoute());
      expect(uptimeSpy).not.toHaveBeenCalled();
      expect(isoSpy).not.toHaveBeenCalled();
    } finally {
      isoSpy.mockRestore();
      uptimeSpy.mockRestore();
    }
  });

  it("sınırlı DB okuması fırlatırsa 503 döner ve sunucu saati okunmaz", async () => {
    migrateDb();
    const client = getAppDb().$client;
    const prepareSpy = vi.spyOn(client, "prepare").mockImplementation(() => {
      throw Object.assign(new Error("SQLITE_IOERR: disk I/O error"), { code: "SQLITE_IOERR" });
    });
    const isoSpy = vi.spyOn(Date.prototype, "toISOString");
    try {
      await expectUnavailable(readyRoute());
      expect(prepareSpy).toHaveBeenCalledTimes(1);
      expect(isoSpy).not.toHaveBeenCalled();
    } finally {
      isoSpy.mockRestore();
      prepareSpy.mockRestore();
    }
  });

  it("eksik DB dosyasında 503 SERVICE_UNAVAILABLE döner ve dosya oluşturmaz", async () => {
    await expectUnavailable(readyRoute());
    expect(fs.existsSync(dbPath)).toBe(false);
  });

  it("ilklendirilmemiş (boş) DB'de 503 döner", async () => {
    openDatabaseConnection(dbPath, { createIfMissing: true }).close();
    await expectUnavailable(readyRoute());
  });

  it("bekleyen migration varsa 503 döner", async () => {
    migrateDb();
    const sqlite = openDatabaseConnection(dbPath);
    sqlite.exec(
      "DELETE FROM __drizzle_migrations WHERE created_at = (SELECT MAX(created_at) FROM __drizzle_migrations)",
    );
    sqlite.close();
    await expectUnavailable(readyRoute());
  });

  it("başarısızlık geçiciyse sonraki çağrı düzelince 200 döner (açılış hatası önbelleğe alınmaz)", async () => {
    await expectUnavailable(readyRoute());
    migrateDb();
    expect(readyRoute().status).toBe(200);
  });

  it("live DB'ye dokunmadan 200 döner (DB dosyası yokken bile)", async () => {
    const response = liveRoute();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
    expect(fs.existsSync(dbPath)).toBe(false);
  });
});
