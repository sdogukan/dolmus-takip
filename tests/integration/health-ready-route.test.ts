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
const NODE_SEMVER = /^\d+\.\d+\.\d+$/;

/**
 * `process.versions`'ı geçici olarak okumaları kaydeden bir Proxy ile
 * değiştirir; `node` okumaları `nodeReads` çağrısı olarak (sıra için),
 * okunan tüm anahtarlar `keys` dizisine yazılır. `node` verilirse
 * `process.versions.node` o değeri döner. `restore` özgün tanımı geri koyar.
 */
function trackProcessVersions(node?: string): {
  nodeReads: ReturnType<typeof vi.fn>;
  keys: PropertyKey[];
  restore: () => void;
} {
  const original = Object.getOwnPropertyDescriptor(process, "versions")!;
  const nodeReads = vi.fn();
  const keys: PropertyKey[] = [];
  const proxy = new Proxy(process.versions, {
    get(target, key, receiver) {
      keys.push(key);
      if (key === "node") {
        nodeReads();
        if (node !== undefined) return node;
      }
      return Reflect.get(target, key, receiver);
    },
  });
  Object.defineProperty(process, "versions", { ...original, value: proxy });
  return {
    nodeReads,
    keys,
    restore: () => Object.defineProperty(process, "versions", original),
  };
}

/**
 * `process.platform`'u geçici olarak her okumayı `reads` çağrısı olarak
 * (sıra için) kaydeden bir getter ile değiştirir. `value` verilirse o değeri,
 * verilmezse özgün değeri döner. `restore` özgün tanımı geri koyar.
 */
function trackProcessPlatform(value?: string): {
  reads: ReturnType<typeof vi.fn>;
  restore: () => void;
} {
  const original = Object.getOwnPropertyDescriptor(process, "platform")!;
  const reads = vi.fn();
  Object.defineProperty(process, "platform", {
    configurable: true,
    enumerable: original.enumerable,
    get() {
      reads();
      return value ?? original.value;
    },
  });
  return {
    reads,
    restore: () => Object.defineProperty(process, "platform", original),
  };
}

/**
 * `process.arch`'ı geçici olarak her okumayı `reads` çağrısı olarak (sıra
 * için) kaydeden bir getter ile değiştirir. `value` verilirse o değeri,
 * verilmezse özgün değeri döner. `restore` özgün tanımı geri koyar.
 */
function trackProcessArch(value?: string): {
  reads: ReturnType<typeof vi.fn>;
  restore: () => void;
} {
  const original = Object.getOwnPropertyDescriptor(process, "arch")!;
  const reads = vi.fn();
  Object.defineProperty(process, "arch", {
    configurable: true,
    enumerable: original.enumerable,
    get() {
      reads();
      return value ?? original.value;
    },
  });
  return {
    reads,
    restore: () => Object.defineProperty(process, "arch", original),
  };
}

/**
 * GET /api/v1/health/ready — gerçek geçici SQLite dosyası.
 * 503 gövdesi yol/SQL/migration ayrıntısı, sürüm, çalışma süresi, sunucu
 * saati, saat dilimi, ortam, Node sürümü, işletim sistemi platformu ve
 * işlemci mimarisi taşımaz; live DB'ye dokunmaz. NODE_ENV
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
    expect(body).not.toHaveProperty("nodeVersion");
    expect(body).not.toHaveProperty("osPlatform");
    expect(body).not.toHaveProperty("arch");
    expect(text).not.toContain(process.versions.node);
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
    expect(logged).not.toContain(process.versions.node);
  }

  it("migrate edilmiş DB'de 200 {status:'ok', version, uptimeSeconds, serverTime, timeZone, environment, nodeVersion, osPlatform, arch} döner (sürüm package.json'dan, süre süreçten, saat UTC, saat dilimi Europe/Istanbul, ortam NODE_ENV'den, Node sürümü process.versions.node'dan, işletim sistemi platformu process.platform'dan, işlemci mimarisi process.arch'tan)", async () => {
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
        nodeVersion: process.versions.node,
        osPlatform: process.platform,
        arch: process.arch,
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
      ["arch", "nodeVersion", "osPlatform", "serverTime", "status", "timeZone", "uptimeSeconds", "version"],
    );
  });

  it("200 gövdesine NODE_ENV dışında hiçbir ortam değişkeni girmez", async () => {
    migrateDb();
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("APP_ORIGIN", "https://ready-canary.example");
    vi.stubEnv("DOLMUS_READY_CANARY", "ready-canary-secret");
    vi.stubEnv("NODE_VERSION", "0.0.0-ready-canary");
    const text = await readyRoute().text();
    expect(Object.keys(JSON.parse(text)).sort()).toEqual(
      [
        "arch",
        "environment",
        "nodeVersion",
        "osPlatform",
        "serverTime",
        "status",
        "timeZone",
        "uptimeSeconds",
        "version",
      ],
    );
    expect(text).not.toContain("ready-canary");
    expect(text).not.toContain(dir);
  });

  it("200 gövdesindeki nodeVersion çalışan sürecin process.versions.node değeridir (X.Y.Z, baştaki v yok)", async () => {
    migrateDb();
    const response = readyRoute();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.nodeVersion).toBe(process.versions.node);
    expect(body.nodeVersion).toMatch(NODE_SEMVER);
    expect(body.nodeVersion.startsWith("v")).toBe(false);
    // `process.version` "v" önekini taşır; uç onu döndürmez.
    expect(body.nodeVersion).not.toBe(process.version);
  });

  it("nodeVersion istek anında yalnız process.versions.node'dan okunur (NODE_VERSION ortam değişkeni ve diğer process.versions girdileri gövdeye girmez)", async () => {
    migrateDb();
    vi.stubEnv("NODE_VERSION", "0.0.0");
    const tracked = trackProcessVersions("99.88.77");
    let response: Response;
    try {
      response = readyRoute();
    } finally {
      tracked.restore();
    }
    expect(response.status).toBe(200);
    const text = await response.text();
    expect(JSON.parse(text).nodeVersion).toBe("99.88.77");
    expect(tracked.nodeReads).toHaveBeenCalledTimes(1);
    expect(tracked.keys).toEqual(["node"]);
    expect(text).not.toContain("0.0.0");
    expect(text).not.toContain(process.versions.openssl);
    expect(text).not.toContain(process.versions.v8);
    expect(text).not.toContain(process.versions.uv);
  });

  it("nodeVersion ancak sınırlı DB okuması başarıyla döndükten sonra okunur", async () => {
    migrateDb();
    const client = getAppDb().$client;
    const realPrepare = client.prepare.bind(client);
    let getSpy: ReturnType<typeof vi.spyOn> | undefined;
    const prepareSpy = vi.spyOn(client, "prepare").mockImplementation(((source: string) => {
      const statement = realPrepare(source);
      getSpy = vi.spyOn(statement, "get");
      return statement;
    }) as typeof client.prepare);
    const tracked = trackProcessVersions();
    try {
      expect(readyRoute().status).toBe(200);
    } finally {
      tracked.restore();
      prepareSpy.mockRestore();
    }
    expect(getSpy).toHaveBeenCalledTimes(1);
    expect(tracked.nodeReads).toHaveBeenCalledTimes(1);
    expect(tracked.nodeReads.mock.invocationCallOrder[0]).toBeGreaterThan(
      getSpy!.mock.invocationCallOrder[0]!,
    );
  });

  it("sınırlı DB okuması fırlatırsa Node sürümü okunmaz; 503 gövdesi ve log satırı nodeVersion taşımaz", async () => {
    migrateDb();
    const client = getAppDb().$client;
    const prepareSpy = vi.spyOn(client, "prepare").mockImplementation(() => {
      throw Object.assign(new Error("SQLITE_IOERR: disk I/O error"), { code: "SQLITE_IOERR" });
    });
    const tracked = trackProcessVersions("99.88.77");
    let response: Response;
    try {
      response = readyRoute();
    } finally {
      tracked.restore();
      prepareSpy.mockRestore();
    }
    expect(tracked.nodeReads).not.toHaveBeenCalled();
    const text = await response.clone().text();
    expect(text).not.toContain("99.88.77");
    expect(String(errorSpy.mock.calls[0]?.[0])).not.toContain("99.88.77");
    await expectUnavailable(response);
  });

  it("DB dosyası yokken Node sürümü okunmaz ve 503 gövdesi nodeVersion taşımaz", async () => {
    const tracked = trackProcessVersions();
    let response: Response;
    try {
      response = readyRoute();
    } finally {
      tracked.restore();
    }
    expect(tracked.nodeReads).not.toHaveBeenCalled();
    await expectUnavailable(response);
  });

  it("osPlatform istek anında process.platform'dan okunur ve değiştirilmeden döner (kırpılmaz, küçültülmez, eşlenmez)", async () => {
    migrateDb();
    for (const value of ["linux", "darwin", "win32", " Linux "]) {
      const tracked = trackProcessPlatform(value);
      let response: Response;
      try {
        response = readyRoute();
      } finally {
        tracked.restore();
      }
      expect(response.status, value).toBe(200);
      expect((await response.json()).osPlatform, value).toBe(value);
      expect(tracked.reads, value).toHaveBeenCalled();
    }
  });

  it("osPlatform PLATFORM/OSTYPE ortam değişkenlerinden veya os modülünden okunmaz", async () => {
    migrateDb();
    vi.stubEnv("PLATFORM", "platform-env-canary");
    vi.stubEnv("OSTYPE", "ostype-env-canary");
    const osPlatformSpy = vi.spyOn(os, "platform");
    const osTypeSpy = vi.spyOn(os, "type");
    let text: string;
    try {
      const response = readyRoute();
      expect(response.status).toBe(200);
      text = await response.text();
      expect(osPlatformSpy).not.toHaveBeenCalled();
      expect(osTypeSpy).not.toHaveBeenCalled();
    } finally {
      osTypeSpy.mockRestore();
      osPlatformSpy.mockRestore();
    }
    expect(JSON.parse(text).osPlatform).toBe(process.platform);
    expect(text).not.toContain("env-canary");
  });

  it("osPlatform ancak sınırlı DB okuması başarıyla döndükten sonra okunur", async () => {
    migrateDb();
    const client = getAppDb().$client;
    const realPrepare = client.prepare.bind(client);
    let getSpy: ReturnType<typeof vi.spyOn> | undefined;
    const prepareSpy = vi.spyOn(client, "prepare").mockImplementation(((source: string) => {
      const statement = realPrepare(source);
      getSpy = vi.spyOn(statement, "get");
      return statement;
    }) as typeof client.prepare);
    const tracked = trackProcessPlatform();
    try {
      expect(readyRoute().status).toBe(200);
    } finally {
      tracked.restore();
      prepareSpy.mockRestore();
    }
    expect(getSpy).toHaveBeenCalledTimes(1);
    expect(tracked.reads).toHaveBeenCalled();
    const getOrder = getSpy!.mock.invocationCallOrder[0]!;
    for (const order of tracked.reads.mock.invocationCallOrder) {
      expect(order).toBeGreaterThan(getOrder);
    }
  });

  it("sınırlı DB okuması fırlatırsa process.platform okunmaz; 503 gövdesi ve log satırı osPlatform taşımaz", async () => {
    migrateDb();
    const client = getAppDb().$client;
    const prepareSpy = vi.spyOn(client, "prepare").mockImplementation(() => {
      throw Object.assign(new Error("SQLITE_IOERR: disk I/O error"), { code: "SQLITE_IOERR" });
    });
    const tracked = trackProcessPlatform("os-platform-canary");
    let response: Response;
    try {
      response = readyRoute();
    } finally {
      tracked.restore();
      prepareSpy.mockRestore();
    }
    expect(tracked.reads).not.toHaveBeenCalled();
    const text = await response.clone().text();
    expect(text).not.toContain("os-platform-canary");
    expect(String(errorSpy.mock.calls[0]?.[0])).not.toContain("os-platform-canary");
    await expectUnavailable(response);
  });

  it("DB dosyası yokken process.platform okunmaz ve 503 gövdesi osPlatform taşımaz", async () => {
    const tracked = trackProcessPlatform("os-platform-canary");
    let response: Response;
    try {
      response = readyRoute();
    } finally {
      tracked.restore();
    }
    expect(tracked.reads).not.toHaveBeenCalled();
    expect(await response.clone().text()).not.toContain("os-platform-canary");
    await expectUnavailable(response);
  });

  it("bekleyen migration varken process.platform okunmaz ve 503 gövdesi osPlatform taşımaz", async () => {
    migrateDb();
    const sqlite = openDatabaseConnection(dbPath);
    sqlite.exec(
      "DELETE FROM __drizzle_migrations WHERE created_at = (SELECT MAX(created_at) FROM __drizzle_migrations)",
    );
    sqlite.close();
    const tracked = trackProcessPlatform("os-platform-canary");
    let response: Response;
    try {
      response = readyRoute();
    } finally {
      tracked.restore();
    }
    expect(tracked.reads).not.toHaveBeenCalled();
    expect(await response.clone().text()).not.toContain("os-platform-canary");
    await expectUnavailable(response);
  });

  it("arch istek anında process.arch'tan okunur ve değiştirilmeden döner (kırpılmaz, küçültülmez, eşlenmez)", async () => {
    migrateDb();
    for (const value of ["arm64", "x64", "ia32", " ARM64 "]) {
      const tracked = trackProcessArch(value);
      let response: Response;
      try {
        response = readyRoute();
      } finally {
        tracked.restore();
      }
      expect(response.status, value).toBe(200);
      const body = await response.json();
      expect(body.arch, value).toBe(value);
      expect(tracked.reads, value).toHaveBeenCalledTimes(1);
      // Platform ve mimari ayrı alanlardır; osPlatform değişmez.
      expect(body.osPlatform, value).toBe(process.platform);
    }
  });

  it("200 gövdesindeki arch alanı osPlatform'dan sonra, son anahtar olarak gelir", async () => {
    migrateDb();
    vi.stubEnv("NODE_ENV", "production");
    const body = await readyRoute().json();
    expect(Object.keys(body)).toEqual([
      "status",
      "version",
      "uptimeSeconds",
      "serverTime",
      "timeZone",
      "environment",
      "nodeVersion",
      "osPlatform",
      "arch",
    ]);
    expect(typeof body.arch).toBe("string");
    expect(body.arch).toBe(process.arch);
  });

  it("arch HOSTTYPE/PROCESSOR_ARCHITECTURE ortam değişkenlerinden veya os.arch()'tan okunmaz", async () => {
    migrateDb();
    vi.stubEnv("HOSTTYPE", "hosttype-env-canary");
    vi.stubEnv("PROCESSOR_ARCHITECTURE", "processor-env-canary");
    const osArchSpy = vi.spyOn(os, "arch").mockReturnValue("os-arch-canary");
    const tracked = trackProcessArch("arch-canary");
    let text: string;
    try {
      const response = readyRoute();
      expect(response.status).toBe(200);
      text = await response.text();
      expect(osArchSpy).not.toHaveBeenCalled();
    } finally {
      tracked.restore();
      osArchSpy.mockRestore();
    }
    expect(JSON.parse(text).arch).toBe("arch-canary");
    expect(tracked.reads).toHaveBeenCalledTimes(1);
    expect(text).not.toContain("env-canary");
    expect(text).not.toContain("os-arch-canary");
  });

  it("arch ancak sınırlı DB okuması başarıyla döndükten sonra okunur", async () => {
    migrateDb();
    const client = getAppDb().$client;
    const realPrepare = client.prepare.bind(client);
    let getSpy: ReturnType<typeof vi.spyOn> | undefined;
    const prepareSpy = vi.spyOn(client, "prepare").mockImplementation(((source: string) => {
      const statement = realPrepare(source);
      getSpy = vi.spyOn(statement, "get");
      return statement;
    }) as typeof client.prepare);
    const tracked = trackProcessArch();
    try {
      expect(readyRoute().status).toBe(200);
    } finally {
      tracked.restore();
      prepareSpy.mockRestore();
    }
    expect(getSpy).toHaveBeenCalledTimes(1);
    expect(tracked.reads).toHaveBeenCalledTimes(1);
    expect(tracked.reads.mock.invocationCallOrder[0]).toBeGreaterThan(
      getSpy!.mock.invocationCallOrder[0]!,
    );
  });

  /**
   * Her 503 yolunda `process.arch` okunmaz, gövde ve log satırı mimariyi
   * taşımaz; gövde baytı baytına `{ error, request_id }`, log satırı da
   * `[health/ready] veritabanı hazır değil (request_id=…): <ad> (<kod>)`
   * biçiminde kalır.
   */
  const unavailablePaths: Array<{
    name: string;
    setup: () => (() => void) | void;
    failure: RegExp;
  }> = [
    {
      name: "DB dosyası yokken",
      setup: () => {},
      failure: /^MissingDatabaseFileError$/,
    },
    {
      name: "ilklendirilmemiş (boş) DB'de",
      setup: () => {
        openDatabaseConnection(dbPath, { createIfMissing: true }).close();
      },
      failure: /^UninitializedDatabaseError$/,
    },
    {
      name: "bekleyen migration varken",
      setup: () => {
        migrateDb();
        const sqlite = openDatabaseConnection(dbPath);
        sqlite.exec(
          "DELETE FROM __drizzle_migrations WHERE created_at = (SELECT MAX(created_at) FROM __drizzle_migrations)",
        );
        sqlite.close();
      },
      failure: /^PendingMigrationsError$/,
    },
    {
      name: "sınırlı DB okuması fırlatırsa",
      setup: () => {
        migrateDb();
        const client = getAppDb().$client;
        const prepareSpy = vi.spyOn(client, "prepare").mockImplementation(() => {
          throw Object.assign(new Error("SQLITE_IOERR: disk I/O error"), { code: "SQLITE_IOERR" });
        });
        return () => prepareSpy.mockRestore();
      },
      failure: /^Error \(SQLITE_IOERR\)$/,
    },
  ];

  for (const { name, setup, failure } of unavailablePaths) {
    it(`${name} process.arch okunmaz; 503 gövdesi ve log satırı arch taşımaz ve önceki biçimde kalır`, async () => {
      const cleanup = setup();
      const tracked = trackProcessArch("arch-canary");
      let response: Response;
      try {
        response = readyRoute();
      } finally {
        tracked.restore();
        cleanup?.();
      }
      expect(tracked.reads).not.toHaveBeenCalled();
      const text = await response.clone().text();
      const body = JSON.parse(text);
      expect(text).toBe(
        JSON.stringify({
          error: {
            code: "SERVICE_UNAVAILABLE",
            message: "Sunucu şu anda hazır değil. Az sonra tekrar deneyin.",
          },
          request_id: body.request_id,
        }),
      );
      expect(text).not.toContain("arch-canary");
      const prefix = `[health/ready] veritabanı hazır değil (request_id=${body.request_id}): `;
      const logged = String(errorSpy.mock.calls[0]?.[0]);
      expect(logged.startsWith(prefix)).toBe(true);
      expect(logged.slice(prefix.length)).toMatch(failure);
      expect(logged).not.toContain("arch-canary");
      await expectUnavailable(response);
    });
  }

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
