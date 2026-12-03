import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readReadyVersionInfo } from "../../src/app/giris/ready-uptime";
import { resetAppDbForTests } from "../../src/server/data/app-db";
import { createDb, openDatabaseConnection } from "../../src/server/data/db";

/**
 * /giris sürüm satırının süre ve sunucu saati kaynağı — gerçek ready
 * handler'ı, gerçek geçici SQLite dosyası. Her başarısızlık ilgili alanı boş
 * bırakır, fırlatmaz.
 */
describe("readReadyVersionInfo", () => {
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

  /** Gerçek ready handler'ının 200 gövdesinde `serverTime`'ı değiştirir (diğer alanlar gerçek). */
  function mockServerTime(serverTime: unknown): void {
    const realJson = Response.prototype.json;
    vi.spyOn(Response.prototype, "json").mockImplementation(async function (this: Response) {
      const body = (await realJson.call(this)) as Record<string, unknown>;
      if (serverTime === undefined) delete body.serverTime;
      else body.serverTime = serverTime;
      return body;
    });
  }

  it("migrate edilmiş DB'de ready 200 gövdesindeki süreç çalışma süresini ve İstanbul saatini döner", async () => {
    migrateDb();
    const before = Math.floor(process.uptime());
    const info = await readReadyVersionInfo();
    const after = Math.floor(process.uptime());
    expect(Number.isInteger(info.uptimeSeconds)).toBe(true);
    expect(info.uptimeSeconds).toBeGreaterThanOrEqual(before);
    expect(info.uptimeSeconds).toBeLessThanOrEqual(after);
    expect(info.serverClock).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("süre ready gövdesinden gelir (sayfa kendi süresini hesaplamaz)", async () => {
    migrateDb();
    vi.spyOn(process, "uptime").mockReturnValue(3725.9);
    expect((await readReadyVersionInfo()).uptimeSeconds).toBe(3725);
  });

  it("saat ready gövdesindeki serverTime'dan Europe/Istanbul HH:MM olarak gelir (süreç saat dilimi kullanılmaz)", async () => {
    migrateDb();
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-09-14T06:07:00.000Z") });
    const originalTz = process.env.TZ;
    process.env.TZ = "America/New_York";
    try {
      expect(await readReadyVersionInfo()).toEqual({ uptimeSeconds: expect.any(Number), serverClock: "09:07" });
    } finally {
      if (originalTz === undefined) delete process.env.TZ;
      else process.env.TZ = originalTz;
      vi.useRealTimers();
    }
  });

  it("İstanbul'da gece yarısını geçen an 00:05 olur (24:05 değil)", async () => {
    migrateDb();
    mockServerTime("2026-09-14T21:05:00.000Z");
    expect(await readReadyVersionInfo()).toEqual({ uptimeSeconds: expect.any(Number), serverClock: "00:05" });
  });

  it("ready tek çağrıda okunur: süre ve saat aynı gövdeden gelir", async () => {
    migrateDb();
    const jsonSpy = vi.spyOn(Response.prototype, "json");
    const uptimeSpy = vi.spyOn(process, "uptime");
    await readReadyVersionInfo();
    expect(jsonSpy).toHaveBeenCalledTimes(1);
    expect(uptimeSpy).toHaveBeenCalledTimes(1);
  });

  it("serverTime eksik, metin değil veya geçersizse saat uydurulmaz; süre yine döner", async () => {
    migrateDb();
    const invalid: unknown[] = [
      undefined,
      null,
      1789366020000,
      true,
      {},
      "",
      "garbage",
      "2026-09-14",
      "2026-09-14T06:07:00Z",
      "2026-09-14T06:07:00.000+03:00",
      "2026-02-30T06:07:00.000Z",
      " 2026-09-14T06:07:00.000Z",
    ];
    for (const value of invalid) {
      vi.restoreAllMocks();
      errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      mockServerTime(value);
      const info = await readReadyVersionInfo();
      expect(info.serverClock, JSON.stringify(value)).toBeUndefined();
      expect(Number.isInteger(info.uptimeSeconds), JSON.stringify(value)).toBe(true);
    }
  });

  it("eksik DB dosyasında (ready 503) boş döner, dosya oluşturmaz ve 503 logu bir kez yazılır", async () => {
    expect(await readReadyVersionInfo()).toEqual({});
    expect(fs.existsSync(dbPath)).toBe(false);
    // 503 logu ready handler'ın kendi satırıdır; yardımcı ayrıca log yazmaz.
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(String(errorSpy.mock.calls[0]?.[0])).toContain("[health/ready] veritabanı hazır değil");
  });

  it("geçersiz süre değerinde (gövdede null) süre boş kalır, saat yine döner", async () => {
    migrateDb();
    vi.spyOn(process, "uptime").mockReturnValue(Number.NaN);
    const info = await readReadyVersionInfo();
    expect(info.uptimeSeconds).toBeUndefined();
    expect(info.serverClock).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
  });

  it("gövde nesne değilse boş döner", async () => {
    migrateDb();
    vi.spyOn(Response.prototype, "json").mockResolvedValue(null);
    expect(await readReadyVersionInfo()).toEqual({});
  });

  it("gövde okunurken hata fırlarsa boş döner", async () => {
    migrateDb();
    vi.spyOn(Response.prototype, "json").mockRejectedValue(new SyntaxError("bozuk gövde"));
    await expect(readReadyVersionInfo()).resolves.toEqual({});
  });

  it("ready handler'ın kendisi fırlatırsa boş döner", async () => {
    errorSpy.mockImplementation(() => {
      throw new Error("log yazılamadı");
    });
    await expect(readReadyVersionInfo()).resolves.toEqual({});
  });
});
