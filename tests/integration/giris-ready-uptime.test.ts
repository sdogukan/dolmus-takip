import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readReadyUptimeSeconds } from "../../src/app/giris/ready-uptime";
import { resetAppDbForTests } from "../../src/server/data/app-db";
import { createDb, openDatabaseConnection } from "../../src/server/data/db";

/**
 * /giris sürüm satırının süre kaynağı — gerçek ready handler'ı, gerçek
 * geçici SQLite dosyası. Her başarısızlık `undefined` döner, fırlatmaz.
 */
describe("readReadyUptimeSeconds", () => {
  let dir: string;
  let dbPath: string;
  const originalDbPath = process.env.DOLMUS_DB_PATH;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "dolmus-takip-giris-uptime-"));
    dbPath = path.join(dir, "app.sqlite");
    process.env.DOLMUS_DB_PATH = dbPath;
    resetAppDbForTests();
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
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

  it("migrate edilmiş DB'de ready 200 gövdesindeki süreç çalışma süresini döner", async () => {
    migrateDb();
    const before = Math.floor(process.uptime());
    const seconds = await readReadyUptimeSeconds();
    const after = Math.floor(process.uptime());
    expect(Number.isInteger(seconds)).toBe(true);
    expect(seconds).toBeGreaterThanOrEqual(before);
    expect(seconds).toBeLessThanOrEqual(after);
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("süre ready gövdesinden gelir (sayfa kendi süresini hesaplamaz)", async () => {
    migrateDb();
    vi.spyOn(process, "uptime").mockReturnValue(3725.9);
    expect(await readReadyUptimeSeconds()).toBe(3725);
  });

  it("eksik DB dosyasında (ready 503) undefined döner ve dosya oluşturmaz", async () => {
    expect(await readReadyUptimeSeconds()).toBeUndefined();
    expect(fs.existsSync(dbPath)).toBe(false);
    // 503 logu ready handler'ın kendi satırıdır; yardımcı ayrıca log yazmaz.
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(String(errorSpy.mock.calls[0]?.[0])).toContain("[health/ready] veritabanı hazır değil");
  });

  it("geçersiz süre değerinde (gövdede null) undefined döner", async () => {
    migrateDb();
    vi.spyOn(process, "uptime").mockReturnValue(Number.NaN);
    expect(await readReadyUptimeSeconds()).toBeUndefined();
  });

  it("gövde okunurken hata fırlarsa undefined döner", async () => {
    migrateDb();
    vi.spyOn(Response.prototype, "json").mockRejectedValue(new SyntaxError("bozuk gövde"));
    await expect(readReadyUptimeSeconds()).resolves.toBeUndefined();
  });

  it("ready handler'ın kendisi fırlatırsa undefined döner", async () => {
    errorSpy.mockImplementation(() => {
      throw new Error("log yazılamadı");
    });
    await expect(readReadyUptimeSeconds()).resolves.toBeUndefined();
  });
});
