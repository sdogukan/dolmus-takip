import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readReadyVersionInfo } from "../../src/app/giris/ready-uptime";
import { resetAppDbForTests } from "../../src/server/data/app-db";
import { createDb, openDatabaseConnection } from "../../src/server/data/db";

/**
 * /giris sürüm satırının süre, sunucu saati, saat dilimi, ortam, Node sürümü,
 * işletim sistemi platformu ve işlemci mimarisi kaynağı —
 * gerçek ready handler'ı, gerçek geçici SQLite dosyası. Her başarısızlık
 * ilgili alanı boş bırakır, fırlatmaz. NODE_ENV (Vitest'te "test") her testte
 * `vi.stubEnv` ile "production"a sabitlenir ve geri alınır.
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
    vi.stubEnv("NODE_ENV", "production");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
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

  /** Gerçek ready handler'ının 200 gövdesinde `timeZone`'u değiştirir (diğer alanlar gerçek). */
  function mockTimeZone(timeZone: unknown): void {
    const realJson = Response.prototype.json;
    vi.spyOn(Response.prototype, "json").mockImplementation(async function (this: Response) {
      const body = (await realJson.call(this)) as Record<string, unknown>;
      if (timeZone === undefined) delete body.timeZone;
      else body.timeZone = timeZone;
      return body;
    });
  }

  /** Gerçek ready handler'ının 200 gövdesinde `environment`'ı değiştirir (diğer alanlar gerçek). */
  function mockEnvironment(environment: unknown): void {
    const realJson = Response.prototype.json;
    vi.spyOn(Response.prototype, "json").mockImplementation(async function (this: Response) {
      const body = (await realJson.call(this)) as Record<string, unknown>;
      if (environment === undefined) delete body.environment;
      else body.environment = environment;
      return body;
    });
  }

  /** Gerçek ready handler'ının 200 gövdesinde `nodeVersion`'ı değiştirir (diğer alanlar gerçek). */
  function mockNodeVersion(nodeVersion: unknown): void {
    const realJson = Response.prototype.json;
    vi.spyOn(Response.prototype, "json").mockImplementation(async function (this: Response) {
      const body = (await realJson.call(this)) as Record<string, unknown>;
      if (nodeVersion === undefined) delete body.nodeVersion;
      else body.nodeVersion = nodeVersion;
      return body;
    });
  }

  /** Gerçek ready handler'ının 200 gövdesinde `osPlatform`'u değiştirir (diğer alanlar gerçek). */
  function mockOsPlatform(osPlatform: unknown): void {
    const realJson = Response.prototype.json;
    vi.spyOn(Response.prototype, "json").mockImplementation(async function (this: Response) {
      const body = (await realJson.call(this)) as Record<string, unknown>;
      if (osPlatform === undefined) delete body.osPlatform;
      else body.osPlatform = osPlatform;
      return body;
    });
  }

  /** Gerçek ready handler'ının 200 gövdesinde `arch`'ı değiştirir (diğer alanlar gerçek). */
  function mockArch(arch: unknown): void {
    const realJson = Response.prototype.json;
    vi.spyOn(Response.prototype, "json").mockImplementation(async function (this: Response) {
      const body = (await realJson.call(this)) as Record<string, unknown>;
      if (arch === undefined) delete body.arch;
      else body.arch = arch;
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
    expect(info.timeZone).toBe("Europe/Istanbul");
    expect(info.environment).toBe("production");
    expect(info.nodeVersion).toBe(process.versions.node);
    expect(info.osPlatform).toBe(process.platform);
    expect(info.arch).toBe(process.arch);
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
      expect(await readReadyVersionInfo()).toEqual({
        uptimeSeconds: expect.any(Number),
        serverClock: "09:07",
        timeZone: "Europe/Istanbul",
        environment: "production",
        nodeVersion: process.versions.node,
        osPlatform: process.platform,
        arch: process.arch,
      });
    } finally {
      if (originalTz === undefined) delete process.env.TZ;
      else process.env.TZ = originalTz;
      vi.useRealTimers();
    }
  });

  it("İstanbul'da gece yarısını geçen an 00:05 olur (24:05 değil)", async () => {
    migrateDb();
    mockServerTime("2026-09-14T21:05:00.000Z");
    expect(await readReadyVersionInfo()).toEqual({
      uptimeSeconds: expect.any(Number),
      serverClock: "00:05",
      timeZone: "Europe/Istanbul",
      environment: "production",
      nodeVersion: process.versions.node,
      osPlatform: process.platform,
      arch: process.arch,
    });
  });

  it("ready tek çağrıda okunur: süre, saat, saat dilimi, ortam, Node sürümü, platform ve mimari aynı gövdeden gelir", async () => {
    migrateDb();
    const jsonSpy = vi.spyOn(Response.prototype, "json");
    const uptimeSpy = vi.spyOn(process, "uptime");
    const info = await readReadyVersionInfo();
    expect(info.timeZone).toBe("Europe/Istanbul");
    expect(info.environment).toBe("production");
    expect(info.nodeVersion).toBe(process.versions.node);
    expect(info.osPlatform).toBe(process.platform);
    expect(info.arch).toBe(process.arch);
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
    expect(info.timeZone).toBe("Europe/Istanbul");
  });

  it("saat dilimi ready gövdesinden değiştirilmeden gelir (WORK_TIME_ZONE'a bağlı değil)", async () => {
    migrateDb();
    for (const value of ["UTC", "America/New_York", "Asia/Tokyo"]) {
      vi.restoreAllMocks();
      mockTimeZone(value);
      const info = await readReadyVersionInfo();
      expect(info.timeZone, value).toBe(value);
      expect(Number.isInteger(info.uptimeSeconds), value).toBe(true);
      expect(info.serverClock, value).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
    }
  });

  it("timeZone eksik, metin değil, boş veya geçerli bir saat dilimi değilse boş kalır (Europe/Istanbul uydurulmaz); süre ve saat yine döner", async () => {
    migrateDb();
    const invalid: unknown[] = [
      undefined,
      null,
      3,
      true,
      {},
      ["Europe/Istanbul"],
      "",
      " ",
      "garbage",
      "Mars/Phobos",
      // Kırpılmaz, büyük/küçük harfi düzeltilmez.
      " Europe/Istanbul",
      "Europe/Istanbul ",
      "europe/istanbul",
      "EUROPE/ISTANBUL",
    ];
    for (const value of invalid) {
      vi.restoreAllMocks();
      errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      mockTimeZone(value);
      const info = await readReadyVersionInfo();
      expect(info.timeZone, JSON.stringify(value)).toBeUndefined();
      expect(Number.isInteger(info.uptimeSeconds), JSON.stringify(value)).toBe(true);
      expect(info.serverClock, JSON.stringify(value)).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
      expect(errorSpy, JSON.stringify(value)).not.toHaveBeenCalled();
    }
  });

  it("takma ad başka bir ada çevrilmez: ya olduğu gibi döner ya boş kalır (Europe/Istanbul'a eşlenmez)", async () => {
    migrateDb();
    for (const value of ["Asia/Istanbul", "Turkey"]) {
      vi.restoreAllMocks();
      mockTimeZone(value);
      const info = await readReadyVersionInfo();
      expect([value, undefined], value).toContain(info.timeZone);
      expect(Number.isInteger(info.uptimeSeconds), value).toBe(true);
    }
  });

  it("geçersiz serverTime saat dilimini boşaltmaz", async () => {
    migrateDb();
    mockServerTime("garbage");
    const info = await readReadyVersionInfo();
    expect(info.serverClock).toBeUndefined();
    expect(info.timeZone).toBe("Europe/Istanbul");
  });

  it("ortam ready gövdesinden değiştirilmeden gelir (sayfa NODE_ENV'i kendisi okumaz)", async () => {
    migrateDb();
    // Gövdedeki değer NODE_ENV'den farklıdır: okuyucu gövdeyi döner.
    for (const value of ["development", "Staging-2", "prod uction", "üretim"]) {
      vi.restoreAllMocks();
      mockEnvironment(value);
      const info = await readReadyVersionInfo();
      expect(info.environment, value).toBe(value);
      expect(Number.isInteger(info.uptimeSeconds), value).toBe(true);
      expect(info.timeZone, value).toBe("Europe/Istanbul");
    }
  });

  it("environment eksik, metin değil, boş veya baş/son boşluklu ise boş kalır (kırpılmaz, NODE_ENV'e düşülmez); diğer alanlar yine döner", async () => {
    migrateDb();
    const invalid: unknown[] = [
      undefined,
      null,
      3,
      true,
      {},
      ["production"],
      "",
      " ",
      " production",
      "production ",
      "\tproduction",
      "production\n",
      "\u00A0production",
    ];
    for (const value of invalid) {
      vi.restoreAllMocks();
      errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      mockEnvironment(value);
      const info = await readReadyVersionInfo();
      expect(info.environment, JSON.stringify(value)).toBeUndefined();
      expect(Number.isInteger(info.uptimeSeconds), JSON.stringify(value)).toBe(true);
      expect(info.serverClock, JSON.stringify(value)).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
      expect(info.timeZone, JSON.stringify(value)).toBe("Europe/Istanbul");
      expect(errorSpy, JSON.stringify(value)).not.toHaveBeenCalled();
    }
  });

  it("NODE_ENV tanımsızken ready gövdesinde ortam yoktur ve okuyucu varsayılan uydurmaz", async () => {
    migrateDb();
    vi.stubEnv("NODE_ENV", undefined);
    const info = await readReadyVersionInfo();
    expect(info.environment).toBeUndefined();
    expect(info.timeZone).toBe("Europe/Istanbul");
  });

  it("geçersiz serverTime ve timeZone ortamı boşaltmaz", async () => {
    migrateDb();
    const realJson = Response.prototype.json;
    vi.spyOn(Response.prototype, "json").mockImplementation(async function (this: Response) {
      const body = (await realJson.call(this)) as Record<string, unknown>;
      return { ...body, serverTime: "garbage", timeZone: "Mars/Phobos", uptimeSeconds: -1 };
    });
    expect(await readReadyVersionInfo()).toEqual({
      uptimeSeconds: undefined,
      serverClock: undefined,
      timeZone: undefined,
      environment: "production",
      nodeVersion: process.versions.node,
      osPlatform: process.platform,
      arch: process.arch,
    });
  });

  it("Node sürümü ready gövdesinden değiştirilmeden gelir (sayfa process.versions'ı kendisi okumaz)", async () => {
    migrateDb();
    // Gövdedeki değer okuyucunun kendi Node sürümünden farklıdır: okuyucu gövdeyi döner.
    for (const value of ["0.0.0", "22.0.10", "99.123.4567"]) {
      vi.restoreAllMocks();
      mockNodeVersion(value);
      const info = await readReadyVersionInfo();
      expect(info.nodeVersion, value).toBe(value);
      expect(Number.isInteger(info.uptimeSeconds), value).toBe(true);
      expect(info.environment, value).toBe("production");
    }
  });

  it("nodeVersion eksik, metin değil, boş veya X.Y.Z değilse boş kalır (kırpılmaz, 'v' atılmaz, process.versions.node'a düşülmez); diğer alanlar yine döner", async () => {
    migrateDb();
    // Okuyucunun kendi sürecinin bir Node sürümü vardır; yine de gövdede yoksa kullanılmaz.
    expect(process.versions.node).toMatch(/^\d+\.\d+\.\d+$/);
    const invalid: unknown[] = [
      undefined,
      null,
      24,
      24.11,
      true,
      {},
      ["24.11.0"],
      "",
      " ",
      "v24.11.0",
      "24.11",
      "24",
      "24.11.0.1",
      "24.11.0-pre",
      "24.11.x",
      " 24.11.0",
      "24.11.0 ",
      "24.11.0\n",
      "\u00A024.11.0",
      "２４.11.0",
    ];
    for (const value of invalid) {
      vi.restoreAllMocks();
      errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      mockNodeVersion(value);
      const info = await readReadyVersionInfo();
      expect(info.nodeVersion, JSON.stringify(value)).toBeUndefined();
      expect(Number.isInteger(info.uptimeSeconds), JSON.stringify(value)).toBe(true);
      expect(info.serverClock, JSON.stringify(value)).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
      expect(info.timeZone, JSON.stringify(value)).toBe("Europe/Istanbul");
      expect(info.environment, JSON.stringify(value)).toBe("production");
      expect(errorSpy, JSON.stringify(value)).not.toHaveBeenCalled();
    }
  });

  it("geçersiz nodeVersion diğer alanları değiştirmez; geçersiz diğer alanlar Node sürümünü boşaltmaz", async () => {
    migrateDb();
    mockNodeVersion("v24.11.0");
    expect(await readReadyVersionInfo()).toEqual({
      uptimeSeconds: expect.any(Number),
      serverClock: expect.stringMatching(/^([01]\d|2[0-3]):[0-5]\d$/),
      timeZone: "Europe/Istanbul",
      environment: "production",
      nodeVersion: undefined,
      osPlatform: process.platform,
      arch: process.arch,
    });
    vi.restoreAllMocks();
    const realJson = Response.prototype.json;
    vi.spyOn(Response.prototype, "json").mockImplementation(async function (this: Response) {
      const body = (await realJson.call(this)) as Record<string, unknown>;
      return { ...body, serverTime: "garbage", timeZone: "Mars/Phobos", environment: "", uptimeSeconds: -1 };
    });
    expect(await readReadyVersionInfo()).toEqual({
      nodeVersion: process.versions.node,
      osPlatform: process.platform,
      arch: process.arch,
    });
  });

  it("platform ready gövdesinden değiştirilmeden gelir (sayfa process.platform'u kendisi okumaz)", async () => {
    migrateDb();
    // Gövdedeki değer okuyucunun kendi platformundan farklıdır: okuyucu gövdeyi döner.
    for (const value of ["darwin", "win32", "Linux", "aix", "<b>linux</b>"]) {
      vi.restoreAllMocks();
      mockOsPlatform(value);
      const info = await readReadyVersionInfo();
      expect(info.osPlatform, value).toBe(value);
      expect(Number.isInteger(info.uptimeSeconds), value).toBe(true);
      expect(info.nodeVersion, value).toBe(process.versions.node);
    }
  });

  it("osPlatform eksik, metin değil, boş veya baş/son boşluklu ise boş kalır (kırpılmaz, process.platform'a düşülmez); diğer alanlar yine döner", async () => {
    migrateDb();
    // Okuyucunun kendi sürecinin bir platformu vardır; yine de gövdede yoksa kullanılmaz.
    expect(process.platform).not.toBe("");
    const invalid: unknown[] = [
      undefined,
      null,
      0,
      true,
      {},
      ["linux"],
      "",
      " ",
      " linux",
      "linux ",
      "\tlinux",
      "linux\n",
      "\u00A0linux",
    ];
    for (const value of invalid) {
      vi.restoreAllMocks();
      errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      mockOsPlatform(value);
      const info = await readReadyVersionInfo();
      expect(info.osPlatform, JSON.stringify(value)).toBeUndefined();
      expect(Number.isInteger(info.uptimeSeconds), JSON.stringify(value)).toBe(true);
      expect(info.serverClock, JSON.stringify(value)).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
      expect(info.timeZone, JSON.stringify(value)).toBe("Europe/Istanbul");
      expect(info.environment, JSON.stringify(value)).toBe("production");
      expect(info.nodeVersion, JSON.stringify(value)).toBe(process.versions.node);
      expect(errorSpy, JSON.stringify(value)).not.toHaveBeenCalled();
    }
  });

  it("geçersiz osPlatform diğer alanları değiştirmez; geçersiz diğer alanlar platformu boşaltmaz", async () => {
    migrateDb();
    mockOsPlatform(" linux ");
    expect(await readReadyVersionInfo()).toEqual({
      uptimeSeconds: expect.any(Number),
      serverClock: expect.stringMatching(/^([01]\d|2[0-3]):[0-5]\d$/),
      timeZone: "Europe/Istanbul",
      environment: "production",
      nodeVersion: process.versions.node,
      osPlatform: undefined,
      arch: process.arch,
    });
    vi.restoreAllMocks();
    const realJson = Response.prototype.json;
    vi.spyOn(Response.prototype, "json").mockImplementation(async function (this: Response) {
      const body = (await realJson.call(this)) as Record<string, unknown>;
      return {
        ...body,
        serverTime: "garbage",
        timeZone: "Mars/Phobos",
        environment: "",
        nodeVersion: "v24.11.0",
        uptimeSeconds: -1,
      };
    });
    expect(await readReadyVersionInfo()).toEqual({ osPlatform: process.platform, arch: process.arch });
  });

  it("mimari ready gövdesinden değiştirilmeden gelir (sayfa process.arch'ı kendisi okumaz)", async () => {
    migrateDb();
    // Gövdedeki değer okuyucunun kendi mimarisinden farklıdır: okuyucu gövdeyi döner.
    for (const value of ["arm64", "x64", "ia32", "ARM64", "<b>x64</b>"].filter((v) => v !== process.arch)) {
      vi.restoreAllMocks();
      mockArch(value);
      const info = await readReadyVersionInfo();
      expect(info.arch, value).toBe(value);
      expect(Number.isInteger(info.uptimeSeconds), value).toBe(true);
      expect(info.osPlatform, value).toBe(process.platform);
    }
  });

  it("arch eksik, metin değil, boş veya baş/son boşluklu ise boş kalır (kırpılmaz, process.arch'a düşülmez); diğer alanlar yine döner", async () => {
    migrateDb();
    // Okuyucunun kendi sürecinin bir mimarisi vardır; yine de gövdede yoksa kullanılmaz.
    expect(process.arch).not.toBe("");
    const invalid: unknown[] = [
      undefined,
      null,
      0,
      64,
      true,
      {},
      ["arm64"],
      "",
      " ",
      " arm64",
      "arm64 ",
      "\tx64",
      "x64\n",
      "\u00A0arm64",
    ];
    for (const value of invalid) {
      vi.restoreAllMocks();
      errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      mockArch(value);
      const info = await readReadyVersionInfo();
      expect(info.arch, JSON.stringify(value)).toBeUndefined();
      expect(Number.isInteger(info.uptimeSeconds), JSON.stringify(value)).toBe(true);
      expect(info.serverClock, JSON.stringify(value)).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
      expect(info.timeZone, JSON.stringify(value)).toBe("Europe/Istanbul");
      expect(info.environment, JSON.stringify(value)).toBe("production");
      expect(info.nodeVersion, JSON.stringify(value)).toBe(process.versions.node);
      expect(info.osPlatform, JSON.stringify(value)).toBe(process.platform);
      expect(errorSpy, JSON.stringify(value)).not.toHaveBeenCalled();
    }
  });

  it("geçersiz arch diğer alanları değiştirmez; geçersiz diğer alanlar mimariyi boşaltmaz", async () => {
    migrateDb();
    mockArch(" arm64 ");
    expect(await readReadyVersionInfo()).toEqual({
      uptimeSeconds: expect.any(Number),
      serverClock: expect.stringMatching(/^([01]\d|2[0-3]):[0-5]\d$/),
      timeZone: "Europe/Istanbul",
      environment: "production",
      nodeVersion: process.versions.node,
      osPlatform: process.platform,
      arch: undefined,
    });
    vi.restoreAllMocks();
    const realJson = Response.prototype.json;
    vi.spyOn(Response.prototype, "json").mockImplementation(async function (this: Response) {
      const body = (await realJson.call(this)) as Record<string, unknown>;
      return {
        ...body,
        serverTime: "garbage",
        timeZone: "Mars/Phobos",
        environment: "",
        nodeVersion: "v24.11.0",
        osPlatform: " linux ",
        uptimeSeconds: -1,
      };
    });
    expect(await readReadyVersionInfo()).toEqual({ arch: process.arch });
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
