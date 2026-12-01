import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as statusRoute } from "../../src/app/api/v1/status/route";
import { resetAppDbForTests } from "../../src/server/data/app-db";
import { createDb, openDatabaseConnection } from "../../src/server/data/db";

/** Beklenen sürüm, route'tan bağımsız olarak kök `package.json`'dan okunur. */
const PACKAGE_VERSION: unknown = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8"),
).version;

const FIXED_NOW = new Date("2026-12-01T18:30:45.123Z");

/**
 * GET /api/v1/status — gerçek geçici SQLite dosyası. Her durumda 200;
 * `database` yalnız DB okunabiliyorsa true. Gövde yol/SQL/hata sınıfı
 * taşımaz; başarısızlıkta tek log satırı aynı request_id'yi taşır.
 */
describe("GET /api/v1/status", () => {
  let dir: string;
  let dbPath: string;
  const originalDbPath = process.env.DOLMUS_DB_PATH;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "dolmus-takip-status-"));
    dbPath = path.join(dir, "app.sqlite");
    process.env.DOLMUS_DB_PATH = dbPath;
    resetAppDbForTests();
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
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

  function stubClock(): void {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(FIXED_NOW);
    vi.spyOn(process, "uptime").mockReturnValue(3725.9);
  }

  /** Gövdeyi okur; başlıkları ve anahtar kümesini doğrular. */
  async function readStatus(
    response: Response,
  ): Promise<{ text: string; body: Record<string, unknown> }> {
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/json");
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    const text = await response.text();
    const body = JSON.parse(text) as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual(
      ["database", "request_id", "serverTime", "uptimeSeconds", "version"].sort(),
    );
    expect(typeof body.request_id).toBe("string");
    expect((body.request_id as string).length).toBeGreaterThan(0);
    return { text, body };
  }

  async function expectDatabaseDown(
    response: Response,
    errorName: string,
  ): Promise<void> {
    const { text, body } = await readStatus(response);
    expect(body).toEqual({
      version: PACKAGE_VERSION,
      uptimeSeconds: 3725,
      serverTime: FIXED_NOW.toISOString(),
      database: false,
      request_id: body.request_id,
    });
    // Gövde DB hatasının içeriğine göre değişmez: yol, dosya adı, SQL,
    // hata sınıfı veya ayrıntı yok.
    expect(text).not.toContain(dir);
    expect(text).not.toContain("app.sqlite");
    expect(text.toLowerCase()).not.toContain("select");
    expect(text.toLowerCase()).not.toContain("businesses");
    expect(text.toLowerCase()).not.toContain("migration");
    expect(text.toLowerCase()).not.toContain("error");
    expect(text).not.toContain(errorName);
    // Sunucu logu: tek satır, aynı request_id, yalnız hata sınıfı (+ kod).
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy.mock.calls[0]).toHaveLength(1);
    const logged = String(errorSpy.mock.calls[0]?.[0]);
    expect(logged).toContain(`request_id=${body.request_id}`);
    expect(logged).toContain(errorName);
    expect(logged).not.toContain(dir);
    expect(logged).not.toContain("app.sqlite");
    expect(logged.toLowerCase()).not.toContain("select");
  }

  it("migrate edilmiş DB'de 200 {version, uptimeSeconds, serverTime, database:true, request_id} döner", async () => {
    migrateDb();
    stubClock();
    const { body } = await readStatus(statusRoute());
    expect(typeof PACKAGE_VERSION).toBe("string");
    // Kesir aşağı yuvarlanır: 3725.9 → 3725 (yukarı yuvarlama 3726 verirdi).
    expect(body).toEqual({
      version: PACKAGE_VERSION,
      uptimeSeconds: 3725,
      serverTime: "2026-12-01T18:30:45.123Z",
      database: true,
      request_id: body.request_id,
    });
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("uptimeSeconds gerçek süreç çalışma süresinden alınan negatif olmayan tam sayı, serverTime UTC ISO 8601'dir", async () => {
    migrateDb();
    const before = Math.floor(process.uptime());
    const startedAt = Date.now();
    const { body } = await readStatus(statusRoute());
    const after = Math.floor(process.uptime());
    expect(Number.isInteger(body.uptimeSeconds)).toBe(true);
    expect(body.uptimeSeconds).toBeGreaterThanOrEqual(before);
    expect(body.uptimeSeconds).toBeLessThanOrEqual(after);
    expect(body.serverTime).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    const serverMs = Date.parse(body.serverTime as string);
    expect(new Date(serverMs).toISOString()).toBe(body.serverTime);
    expect(serverMs).toBeGreaterThanOrEqual(startedAt);
    expect(serverMs).toBeLessThanOrEqual(Date.now());
    expect(body.database).toBe(true);
  });

  it("eksik DB dosyasında 200 ve database:false döner, dosya oluşturmaz", async () => {
    stubClock();
    await expectDatabaseDown(statusRoute(), "MissingDatabaseFileError");
    expect(fs.existsSync(dbPath)).toBe(false);
  });

  it("ilklendirilmemiş (boş) DB'de 200 ve database:false döner", async () => {
    openDatabaseConnection(dbPath, { createIfMissing: true }).close();
    stubClock();
    await expectDatabaseDown(statusRoute(), "UninitializedDatabaseError");
  });

  it("bekleyen migration varsa 200 ve database:false döner", async () => {
    migrateDb();
    const sqlite = openDatabaseConnection(dbPath);
    sqlite.exec(
      "DELETE FROM __drizzle_migrations WHERE created_at = (SELECT MAX(created_at) FROM __drizzle_migrations)",
    );
    sqlite.close();
    stubClock();
    await expectDatabaseDown(statusRoute(), "PendingMigrationsError");
  });

  it("açık bağlantıda okuma hata verirse database:false döner; log yalnız sınıf adı ve SQLite kodunu taşır", async () => {
    migrateDb();
    expect((await statusRoute().json()).database).toBe(true);
    const sqlite = openDatabaseConnection(dbPath);
    sqlite.exec("ALTER TABLE businesses RENAME TO businesses_renamed");
    sqlite.close();
    stubClock();
    await expectDatabaseDown(statusRoute(), "SqliteError (SQLITE_ERROR)");
    const logged = String(errorSpy.mock.calls[0]?.[0]);
    expect(logged).not.toContain("no such table");
    expect(logged).not.toContain("businesses");
  });

  it("database:false yanıtından sonra DB hazır olunca sonraki çağrı database:true döner (sonuç önbelleğe alınmaz)", async () => {
    stubClock();
    await expectDatabaseDown(statusRoute(), "MissingDatabaseFileError");
    migrateDb();
    const { body } = await readStatus(statusRoute());
    expect(body.database).toBe(true);
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });

  it("her çağrı ayrı bir request_id üretir", async () => {
    migrateDb();
    const first = await statusRoute().json();
    const second = await statusRoute().json();
    expect(first.request_id).not.toBe(second.request_id);
  });
});
