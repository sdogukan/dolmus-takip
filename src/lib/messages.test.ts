import { describe, expect, it } from "vitest";
import {
  COMMON_SCREEN_MESSAGES,
  ERROR_CODE_MESSAGES,
  formatAppVersionLabel,
  formatUptimeLabel,
  getErrorMessage,
  LOGIN_HELP_TEXT,
  PERSON_ANONYMIZE_MESSAGES,
  PRIVACY_NOTICE,
  WORK_ENTRY_MESSAGES,
  VEHICLE_FORGOT_PASSWORD_TEXT,
  VEHICLE_LOGIN_FIELD_MESSAGES,
  VEHICLE_LOGIN_RESULT_MESSAGES,
} from "./messages";

/**
 * Birim testleri — T1.4 ADIM 2/2, S1.4. Saf sabit/eşleme dosyası; DB/ağ
 * yok (`vitest.config.mts` "unit" projesi).
 */
describe("messages", () => {
  it("SESSION_EXPIRED ve SESSION_REVOKED S1.4 AC6 metnini BİREBİR ve AYNI döner", () => {
    expect(getErrorMessage("SESSION_EXPIRED")).toBe(
      "Oturumun sona erdi. Yeniden giriş yap.",
    );
    expect(getErrorMessage("SESSION_REVOKED")).toBe(
      "Oturumun sona erdi. Yeniden giriş yap.",
    );
    expect(getErrorMessage("SESSION_EXPIRED")).toBe(
      getErrorMessage("SESSION_REVOKED"),
    );
  });

  it("bilinmeyen kod için undefined döner (uydurma fallback YOK)", () => {
    expect(getErrorMessage("HIC_BOYLE_BIR_KOD")).toBeUndefined();
  });

  it("CSRF/origin kodları 'Bu işlem için erişimin yok.' metnini kullanır", () => {
    expect(ERROR_CODE_MESSAGES.CSRF_TOKEN_INVALID).toBe(
      "Bu işlem için erişimin yok.",
    );
    expect(ERROR_CODE_MESSAGES.ORIGIN_INVALID).toBe(
      "Bu işlem için erişimin yok.",
    );
  });

  it("giriş ekranlarının yardım ve şifre unutma metinleri birebir taşınır", () => {
    expect(VEHICLE_FORGOT_PASSWORD_TEXT).toBe(
      "Şifreni unuttuysan hesabını açan ekipten yenisini iste.",
    );
    expect(LOGIN_HELP_TEXT).toBe(
      "Giriş yapamıyorsan hesabını açan ekipten yardım al.",
    );
  });

  it("ortak durumların sabit ekran metinleri birebir taşınır", () => {
    expect(COMMON_SCREEN_MESSAGES.loading).toBe("Kayıtlar yükleniyor…");
    expect(COMMON_SCREEN_MESSAGES.trulyEmptyPeriod).toBe("Bu dönemde kayıt yok.");
    expect(COMMON_SCREEN_MESSAGES.saving).toBe("Kaydediliyor…");
    expect(COMMON_SCREEN_MESSAGES.savedSuccessfully).toBe("Kaydedildi.");
    expect(COMMON_SCREEN_MESSAGES.checkingResultAfterDisconnect).toBe(
      "Kaydın sonucu kontrol ediliyor.",
    );
    expect(COMMON_SCREEN_MESSAGES.knownDisconnectBeforeSubmit).toBe(
      "Bağlantı yok. Henüz kaydedilmedi.",
    );
    expect(COMMON_SCREEN_MESSAGES.concurrentEditConflict).toBe(
      "Bu kayıt değişmiş. Güncel halini açıp tekrar kontrol et.",
    );
    expect(COMMON_SCREEN_MESSAGES.correctedAndConfirmed).toBe(
      "Kayıt düzeltildi ve onaylandı.",
    );
    expect(COMMON_SCREEN_MESSAGES.reportLoadFailed).toBe(
      "Rapor yüklenemedi. Tekrar dene.",
    );
    expect(COMMON_SCREEN_MESSAGES.sessionEnded).toBe(
      "Oturumun sona erdi. Yeniden giriş yap.",
    );
    expect(COMMON_SCREEN_MESSAGES.unauthorizedOrInactiveAccess).toBe(
      "Bu işlem için erişimin yok.",
    );
  });

  it("T1.2 — INVALID_CREDENTIALS/RATE_LIMITED/HASH_QUEUE_FULL sabit metinleri birebir taşır", () => {
    expect(getErrorMessage("INVALID_CREDENTIALS")).toBe(
      "Plaka veya şifre yanlış.",
    );
    expect(getErrorMessage("RATE_LIMITED")).toBe(
      "Çok fazla deneme. Lütfen biraz bekleyip tekrar dene.",
    );
    expect(getErrorMessage("HASH_QUEUE_FULL")).toBe(
      "Sistem şu anda yoğun. Lütfen tekrar dene.",
    );
  });

  it("T1.2 — VEHICLE_LOGIN_FIELD_MESSAGES plaka/şifre alan hatalarını taşır", () => {
    expect(VEHICLE_LOGIN_FIELD_MESSAGES.plateEmpty).toBe("Plakayı gir.");
    expect(VEHICLE_LOGIN_FIELD_MESSAGES.plateInvalidFormat).toBe(
      "Plaka biçimi geçersiz.",
    );
    expect(VEHICLE_LOGIN_FIELD_MESSAGES.passwordEmpty).toBe("Şifreyi gir.");
  });

  it("T1.2 ADIM 2/2 — VEHICLE_LOGIN_RESULT_MESSAGES.networkError giriş ekranının ağ hatası metnini taşır", () => {
    expect(VEHICLE_LOGIN_RESULT_MESSAGES.networkError).toBe(
      "Bağlantı kurulamadı. Tekrar dene.",
    );
  });

  it("T2.1 — VERSION_CONFLICT, COMMON_SCREEN_MESSAGES.concurrentEditConflict ile BİREBİR ve AYNI kaynaktan gelir", () => {
    expect(getErrorMessage("VERSION_CONFLICT")).toBe(
      "Bu kayıt değişmiş. Güncel halini açıp tekrar kontrol et.",
    );
    expect(getErrorMessage("VERSION_CONFLICT")).toBe(
      COMMON_SCREEN_MESSAGES.concurrentEditConflict,
    );
  });

  it("T2.1 — TARGET_INACTIVE_FOR_WRITE/REQUEST_ID_REUSED/FORBIDDEN kod eşlemeleri tanımlıdır", () => {
    expect(getErrorMessage("TARGET_INACTIVE_FOR_WRITE")).toBe(
      "İşletme veya araç artık pasif; bu işlem yapılamaz.",
    );
    expect(getErrorMessage("REQUEST_ID_REUSED")).toBe(
      "Bu işlem başka bir denemeyle çakıştı. Sayfayı yenileyip tekrar dene.",
    );
    expect(getErrorMessage("FORBIDDEN")).toBe(
      COMMON_SCREEN_MESSAGES.unauthorizedOrInactiveAccess,
    );
  });

  it("VALIDATION_ERROR genel doğrulama metnini taşır", () => {
    expect(getErrorMessage("VALIDATION_ERROR")).toBe(
      "Girilen bilgiler geçersiz. Alanları kontrol edip tekrar dene.",
    );
  });

  it("T3.7 — kayıt sonucu ve belirsiz sonuç metinleri onaylı ekran metinleriyle birebir", () => {
    expect(WORK_ENTRY_MESSAGES.connectionFailed).toBe("Bağlantı yok. Henüz kaydedilmedi.");
    expect(WORK_ENTRY_MESSAGES.checking).toBe("Kaydın sonucu kontrol ediliyor.");
    expect(WORK_ENTRY_MESSAGES.checking).toBe(COMMON_SCREEN_MESSAGES.checkingResultAfterDisconnect);
    expect(WORK_ENTRY_MESSAGES.saved).toBe("Kaydedildi");
    expect(WORK_ENTRY_MESSAGES.refresh).toBe("Yenile");
    expect(WORK_ENTRY_MESSAGES.openEntry).toBe("Kaydı aç");
    expect(WORK_ENTRY_MESSAGES.newEntry).toBe("Başka bir çalışma kaydı gir");
    expect(WORK_ENTRY_MESSAGES.resultHint).toBe("Mal sahibi parayı aldığında burada görebileceksin.");
    expect(WORK_ENTRY_MESSAGES.savedWho("Ahmet Yılmaz", "35 ABC 123")).toBe("Ahmet Yılmaz · 35 ABC 123");
    expect(WORK_ENTRY_MESSAGES.savedWhen("14 Eylül 2026", "08:00–17:30")).toBe("14 Eylül 2026 · 08:00–17:30");
  });

  it("T3.7 — belirsiz sonuç 'Henüz kaydedilmedi' DEMEZ; 'Yenile' hatası kaydın silindiğini iddia etmez", () => {
    expect(WORK_ENTRY_MESSAGES.stillOffline).not.toMatch(/Henüz kaydedilmedi/);
    expect(WORK_ENTRY_MESSAGES.checkHint).not.toMatch(/Henüz kaydedilmedi/);
    expect(WORK_ENTRY_MESSAGES.refreshFailed).not.toMatch(/sil/i);
  });

  it("T4.2 — fark metni tarafsızdır: 'Beklenenden 200,00 TL az.' / 'fazla.'; hiçbir metin 'Ödenmedi' ya da 'Borç' demez", () => {
    expect(WORK_ENTRY_MESSAGES.receivedShortfall("200,00 TL")).toBe("Beklenenden 200,00 TL az.");
    expect(WORK_ENTRY_MESSAGES.receivedExcess("200,00 TL")).toBe("Beklenenden 200,00 TL fazla.");
    const texts = Object.values(WORK_ENTRY_MESSAGES).map((value) =>
      typeof value === "function"
        ? (value as (...args: string[]) => string)("Örnek", "Örnek")
        : String(value),
    );
    expect(texts.length).toBeGreaterThan(0);
    for (const text of texts) {
      expect(text).not.toMatch(/Ödenmedi|Borç/i);
    }
  });

  it("T4.3 — düzelt ve onayla metinleri sabittir; başarı metni ortak ekran metnidir", () => {
    expect(WORK_ENTRY_MESSAGES.correctTitle).toBe("Onaylanmış kaydı düzelt");
    expect(WORK_ENTRY_MESSAGES.newExpectedLabel).toBe("Yeni beklenen teslim");
    expect(WORK_ENTRY_MESSAGES.correctSubmit).toBe("Düzelt ve onayla");
    expect(WORK_ENTRY_MESSAGES.correctCancel).toBe("Vazgeç");
    expect(WORK_ENTRY_MESSAGES.editTitle).toBe("Kaydı düzenle");
    expect(WORK_ENTRY_MESSAGES.correctUnknownResult).not.toMatch(/Henüz kaydedilmedi/);
    expect(COMMON_SCREEN_MESSAGES.correctedAndConfirmed).toBe("Kayıt düzeltildi ve onaylandı.");
  });

  it("sürüm satırı 'Sürüm {sürüm}' biçimindedir; sürüm metni değiştirilmeden eklenir", () => {
    expect(formatAppVersionLabel("0.1.0")).toBe("Sürüm 0.1.0");
    expect(formatAppVersionLabel("1.2.3-rc.1")).toBe("Sürüm 1.2.3-rc.1");
  });

  it("çalışma süresi en büyük tam birimle, aşağı yuvarlanarak yazılır (birim sınırları)", () => {
    expect(formatUptimeLabel(0)).toBe("1 dakikadan kısa süredir çalışıyor");
    expect(formatUptimeLabel(59)).toBe("1 dakikadan kısa süredir çalışıyor");
    expect(formatUptimeLabel(59.9)).toBe("1 dakikadan kısa süredir çalışıyor");
    expect(formatUptimeLabel(60)).toBe("1 dakikadır çalışıyor");
    expect(formatUptimeLabel(119)).toBe("1 dakikadır çalışıyor");
    expect(formatUptimeLabel(120)).toBe("2 dakikadır çalışıyor");
    expect(formatUptimeLabel(3599)).toBe("59 dakikadır çalışıyor");
    expect(formatUptimeLabel(3600)).toBe("1 saattir çalışıyor");
    expect(formatUptimeLabel(7199)).toBe("1 saattir çalışıyor");
    expect(formatUptimeLabel(86399)).toBe("23 saattir çalışıyor");
    expect(formatUptimeLabel(86400)).toBe("1 gündür çalışıyor");
    expect(formatUptimeLabel(172799)).toBe("1 gündür çalışıyor");
    expect(formatUptimeLabel(400 * 86400)).toBe("400 gündür çalışıyor");
  });

  it("geçersiz çalışma süresi (negatif, NaN, sonsuz) için metin uydurulmaz", () => {
    for (const value of [-1, -0.5, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(formatUptimeLabel(value), String(value)).toBeUndefined();
    }
  });

  it("sürüm satırı süre varsa 'Sürüm {sürüm} · {süre metni}' biçimindedir (boşluk, U+00B7, boşluk)", () => {
    expect(formatAppVersionLabel("0.1.0", 0)).toBe("Sürüm 0.1.0 · 1 dakikadan kısa süredir çalışıyor");
    expect(formatAppVersionLabel("0.1.0", 3600)).toBe("Sürüm 0.1.0 · 1 saattir çalışıyor");
    expect(formatAppVersionLabel("1.2.3-rc.1", 86400)).toBe("Sürüm 1.2.3-rc.1 · 1 gündür çalışıyor");
  });

  it("süre yoksa veya geçersizse sürüm satırı tam olarak 'Sürüm {sürüm}' olur", () => {
    expect(formatAppVersionLabel("0.1.0", undefined)).toBe("Sürüm 0.1.0");
    for (const value of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(formatAppVersionLabel("0.1.0", value), String(value)).toBe("Sürüm 0.1.0");
    }
  });

  it("sunucu saati varsa satırın sonuna ' · Sunucu saati HH:MM' eklenir (süreli ve süresiz)", () => {
    expect(formatAppVersionLabel("0.1.0", 3600, "09:07")).toBe(
      "Sürüm 0.1.0 · 1 saattir çalışıyor · Sunucu saati 09:07",
    );
    expect(formatAppVersionLabel("0.1.0", 0, "00:05")).toBe(
      "Sürüm 0.1.0 · 1 dakikadan kısa süredir çalışıyor · Sunucu saati 00:05",
    );
    expect(formatAppVersionLabel("1.2.3-rc.1", undefined, "23:59")).toBe("Sürüm 1.2.3-rc.1 · Sunucu saati 23:59");
    expect(formatAppVersionLabel("0.1.0", Number.NaN, "09:07")).toBe("Sürüm 0.1.0 · Sunucu saati 09:07");
  });

  it("sunucu saati yoksa veya HH:MM (00–23, 00–59) değilse saat parçası yazılmaz", () => {
    expect(formatAppVersionLabel("0.1.0", 3600, undefined)).toBe("Sürüm 0.1.0 · 1 saattir çalışıyor");
    for (const value of ["", "NaN:NaN", "24:00", "9:07", "09:7", "09:60", " 09:07", "09:07 ", "09:07:00"]) {
      expect(formatAppVersionLabel("0.1.0", 3600, value), JSON.stringify(value)).toBe(
        "Sürüm 0.1.0 · 1 saattir çalışıyor",
      );
      expect(formatAppVersionLabel("0.1.0", undefined, value), JSON.stringify(value)).toBe("Sürüm 0.1.0");
    }
  });

  it("saat dilimi varsa satırın en sonuna ' · Saat dilimi: {değer}' eklenir; değer değiştirilmez", () => {
    expect(formatAppVersionLabel("0.1.0", 3600, "09:07", "Europe/Istanbul")).toBe(
      "Sürüm 0.1.0 · 1 saattir çalışıyor · Sunucu saati 09:07 · Saat dilimi: Europe/Istanbul",
    );
    expect(formatAppVersionLabel("0.1.0", undefined, undefined, "Europe/Istanbul")).toBe(
      "Sürüm 0.1.0 · Saat dilimi: Europe/Istanbul",
    );
    expect(formatAppVersionLabel("0.1.0", 3600, undefined, "UTC")).toBe(
      "Sürüm 0.1.0 · 1 saattir çalışıyor · Saat dilimi: UTC",
    );
    // Geçersiz süre/saat saat dilimini düşürmez.
    expect(formatAppVersionLabel("0.1.0", Number.NaN, "24:00", "Europe/Istanbul")).toBe(
      "Sürüm 0.1.0 · Saat dilimi: Europe/Istanbul",
    );
  });

  it("saat dilimi yoksa veya boşsa çıktı saat dilimsiz çağrıyla birebir aynıdır", () => {
    const cases: [number | undefined, string | undefined][] = [
      [undefined, undefined],
      [3600, undefined],
      [undefined, "23:59"],
      [0, "00:05"],
      [Number.NaN, "09:07"],
    ];
    for (const [uptime, clock] of cases) {
      const withoutZone = formatAppVersionLabel("0.1.0", uptime, clock);
      expect(formatAppVersionLabel("0.1.0", uptime, clock, undefined)).toBe(withoutZone);
      expect(formatAppVersionLabel("0.1.0", uptime, clock, "")).toBe(withoutZone);
      expect(withoutZone).not.toContain("Saat dilimi");
    }
  });

  it("ortam varsa satırın en sonuna ' · Ortam: {değer}' eklenir; değer değiştirilmez", () => {
    expect(formatAppVersionLabel("0.1.0", 3600, "09:07", "Europe/Istanbul", "production")).toBe(
      "Sürüm 0.1.0 · 1 saattir çalışıyor · Sunucu saati 09:07 · Saat dilimi: Europe/Istanbul · Ortam: production",
    );
    expect(formatAppVersionLabel("0.1.0", undefined, undefined, undefined, "development")).toBe(
      "Sürüm 0.1.0 · Ortam: development",
    );
    expect(formatAppVersionLabel("0.1.0", 3600, undefined, "UTC", "Staging-2")).toBe(
      "Sürüm 0.1.0 · 1 saattir çalışıyor · Saat dilimi: UTC · Ortam: Staging-2",
    );
    // Değer React metni olarak çizilir; burada kaçışlanmaz veya değiştirilmez.
    expect(formatAppVersionLabel("0.1.0", undefined, undefined, undefined, "<b>prod</b>")).toBe(
      "Sürüm 0.1.0 · Ortam: <b>prod</b>",
    );
    // Geçersiz süre/saat/boş saat dilimi ortamı düşürmez.
    expect(formatAppVersionLabel("0.1.0", Number.NaN, "24:00", "", "production")).toBe(
      "Sürüm 0.1.0 · Ortam: production",
    );
  });

  it("ortam yoksa veya boşsa çıktı ortamsız çağrıyla birebir aynıdır", () => {
    const cases: [number | undefined, string | undefined, string | undefined][] = [
      [undefined, undefined, undefined],
      [3600, undefined, undefined],
      [undefined, "23:59", undefined],
      [undefined, undefined, "Europe/Istanbul"],
      [0, "00:05", "Europe/Istanbul"],
      [Number.NaN, "09:07", "UTC"],
    ];
    for (const [uptime, clock, zone] of cases) {
      const withoutEnvironment = formatAppVersionLabel("0.1.0", uptime, clock, zone);
      expect(formatAppVersionLabel("0.1.0", uptime, clock, zone, undefined)).toBe(withoutEnvironment);
      expect(formatAppVersionLabel("0.1.0", uptime, clock, zone, "")).toBe(withoutEnvironment);
      expect(withoutEnvironment).not.toContain("Ortam");
    }
  });

  it("Node sürümü varsa satırın en sonuna, ortamdan sonra ' · Node: {değer}' eklenir; değer değiştirilmez", () => {
    expect(formatAppVersionLabel("0.1.0", 3600, "09:07", "Europe/Istanbul", "production", "24.11.0")).toBe(
      "Sürüm 0.1.0 · 1 saattir çalışıyor · Sunucu saati 09:07 · Saat dilimi: Europe/Istanbul · Ortam: production · Node: 24.11.0",
    );
    expect(formatAppVersionLabel("0.1.0", undefined, undefined, undefined, undefined, "24.11.0")).toBe(
      "Sürüm 0.1.0 · Node: 24.11.0",
    );
    expect(formatAppVersionLabel("0.1.0", 3600, undefined, "UTC", undefined, "22.0.10")).toBe(
      "Sürüm 0.1.0 · 1 saattir çalışıyor · Saat dilimi: UTC · Node: 22.0.10",
    );
    // Biçim denetimi okuyanındır; burada "v" atılmaz, kırpılmaz.
    expect(formatAppVersionLabel("0.1.0", undefined, undefined, undefined, undefined, "v24.11.0")).toBe(
      "Sürüm 0.1.0 · Node: v24.11.0",
    );
    // Geçersiz süre/saat, boş saat dilimi ve ortam Node parçasını düşürmez.
    expect(formatAppVersionLabel("0.1.0", Number.NaN, "24:00", "", "", "24.11.0")).toBe("Sürüm 0.1.0 · Node: 24.11.0");
  });

  it("Node sürümü yoksa veya boşsa çıktı beş bağımsız değişkenli çağrıyla birebir aynıdır", () => {
    const cases: [number | undefined, string | undefined, string | undefined, string | undefined][] = [
      [undefined, undefined, undefined, undefined],
      [3600, "09:07", "Europe/Istanbul", "production"],
      [3600, undefined, undefined, undefined],
      [undefined, "23:59", undefined, undefined],
      [undefined, undefined, "Europe/Istanbul", undefined],
      [undefined, undefined, undefined, "production"],
      [Number.NaN, "09:07", "UTC", ""],
    ];
    for (const [uptime, clock, zone, environment] of cases) {
      const withoutNode = formatAppVersionLabel("0.1.0", uptime, clock, zone, environment);
      expect(formatAppVersionLabel("0.1.0", uptime, clock, zone, environment, undefined)).toBe(withoutNode);
      expect(formatAppVersionLabel("0.1.0", uptime, clock, zone, environment, "")).toBe(withoutNode);
      expect(withoutNode).not.toContain("Node");
    }
    expect(formatAppVersionLabel("0.1.0", 3600, "09:07", "Europe/Istanbul", "production", undefined)).toBe(
      "Sürüm 0.1.0 · 1 saattir çalışıyor · Sunucu saati 09:07 · Saat dilimi: Europe/Istanbul · Ortam: production",
    );
  });

  it("platform varsa satırın en sonuna, Node sürümünden sonra ' · Platform: {değer}' eklenir; değer değiştirilmez", () => {
    expect(
      formatAppVersionLabel("0.1.0", 3600, "09:07", "Europe/Istanbul", "production", "24.11.0", "linux"),
    ).toBe(
      "Sürüm 0.1.0 · 1 saattir çalışıyor · Sunucu saati 09:07 · Saat dilimi: Europe/Istanbul · Ortam: production · Node: 24.11.0 · Platform: linux",
    );
    expect(formatAppVersionLabel("0.1.0", undefined, undefined, undefined, undefined, undefined, "darwin")).toBe(
      "Sürüm 0.1.0 · Platform: darwin",
    );
    expect(formatAppVersionLabel("0.1.0", 3600, undefined, "UTC", undefined, "22.0.10", "win32")).toBe(
      "Sürüm 0.1.0 · 1 saattir çalışıyor · Saat dilimi: UTC · Node: 22.0.10 · Platform: win32",
    );
    // Doğrulama okuyanındır; burada kırpılmaz, küçültülmez, kaçışlanmaz.
    expect(formatAppVersionLabel("0.1.0", undefined, undefined, undefined, undefined, undefined, " Linux ")).toBe(
      "Sürüm 0.1.0 · Platform:  Linux ",
    );
    expect(formatAppVersionLabel("0.1.0", undefined, undefined, undefined, undefined, undefined, "<b>linux</b>")).toBe(
      "Sürüm 0.1.0 · Platform: <b>linux</b>",
    );
    // Geçersiz süre/saat, boş saat dilimi, ortam ve Node sürümü platform parçasını düşürmez.
    expect(formatAppVersionLabel("0.1.0", Number.NaN, "24:00", "", "", "", "linux")).toBe(
      "Sürüm 0.1.0 · Platform: linux",
    );
    // Parça satırda bir kez geçer.
    const full = formatAppVersionLabel("0.1.0", 3600, "09:07", "Europe/Istanbul", "production", "24.11.0", "linux");
    expect(full.split("Platform: ")).toHaveLength(2);
  });

  it("platform yoksa veya boşsa çıktı altı bağımsız değişkenli çağrıyla birebir aynıdır", () => {
    const cases: [number | undefined, string | undefined, string | undefined, string | undefined, string | undefined][] =
      [
        [undefined, undefined, undefined, undefined, undefined],
        [3600, "09:07", "Europe/Istanbul", "production", "24.11.0"],
        [3600, undefined, undefined, undefined, undefined],
        [undefined, "23:59", undefined, undefined, undefined],
        [undefined, undefined, "Europe/Istanbul", undefined, undefined],
        [undefined, undefined, undefined, "production", undefined],
        [undefined, undefined, undefined, undefined, "24.11.0"],
        [Number.NaN, "09:07", "UTC", "", ""],
      ];
    for (const [uptime, clock, zone, environment, node] of cases) {
      const withoutPlatform = formatAppVersionLabel("0.1.0", uptime, clock, zone, environment, node);
      expect(formatAppVersionLabel("0.1.0", uptime, clock, zone, environment, node, undefined)).toBe(withoutPlatform);
      expect(formatAppVersionLabel("0.1.0", uptime, clock, zone, environment, node, "")).toBe(withoutPlatform);
      expect(withoutPlatform).not.toContain("Platform");
    }
    expect(formatAppVersionLabel("0.1.0", 3600, "09:07", "Europe/Istanbul", "production", "24.11.0", "")).toBe(
      "Sürüm 0.1.0 · 1 saattir çalışıyor · Sunucu saati 09:07 · Saat dilimi: Europe/Istanbul · Ortam: production · Node: 24.11.0",
    );
  });

  it("mimari varsa satırın en sonuna, platformdan sonra ' · Mimari: {değer}' eklenir; değer değiştirilmez", () => {
    expect(
      formatAppVersionLabel("0.1.0", 3600, "09:07", "Europe/Istanbul", "production", "24.11.0", "linux", "arm64"),
    ).toBe(
      "Sürüm 0.1.0 · 1 saattir çalışıyor · Sunucu saati 09:07 · Saat dilimi: Europe/Istanbul · Ortam: production · Node: 24.11.0 · Platform: linux · Mimari: arm64",
    );
    expect(
      formatAppVersionLabel("0.1.0", undefined, undefined, undefined, undefined, undefined, undefined, "x64"),
    ).toBe("Sürüm 0.1.0 · Mimari: x64");
    expect(formatAppVersionLabel("0.1.0", 3600, undefined, "UTC", undefined, "22.0.10", undefined, "arm64")).toBe(
      "Sürüm 0.1.0 · 1 saattir çalışıyor · Saat dilimi: UTC · Node: 22.0.10 · Mimari: arm64",
    );
    // Doğrulama okuyanındır; burada kırpılmaz, küçültülmez, kaçışlanmaz.
    expect(
      formatAppVersionLabel("0.1.0", undefined, undefined, undefined, undefined, undefined, undefined, " ARM64 "),
    ).toBe("Sürüm 0.1.0 · Mimari:  ARM64 ");
    expect(
      formatAppVersionLabel("0.1.0", undefined, undefined, undefined, undefined, undefined, undefined, "<b>x64</b>"),
    ).toBe("Sürüm 0.1.0 · Mimari: <b>x64</b>");
    // Geçersiz süre/saat, boş saat dilimi, ortam, Node sürümü ve platform mimari parçasını düşürmez.
    expect(formatAppVersionLabel("0.1.0", Number.NaN, "24:00", "", "", "", "", "arm64")).toBe(
      "Sürüm 0.1.0 · Mimari: arm64",
    );
    expect(formatAppVersionLabel("0.1.0", -1, "9:07", undefined, "production", "", "linux", "arm64")).toBe(
      "Sürüm 0.1.0 · Ortam: production · Platform: linux · Mimari: arm64",
    );
    // Parça satırda bir kez ve en sonda geçer.
    const full = formatAppVersionLabel(
      "0.1.0",
      3600,
      "09:07",
      "Europe/Istanbul",
      "production",
      "24.11.0",
      "linux",
      "arm64",
    );
    expect(full.split("Mimari: ")).toHaveLength(2);
    expect(full.endsWith(" · Mimari: arm64")).toBe(true);
  });

  it("mimari yoksa veya boşsa çıktı yedi bağımsız değişkenli çağrıyla birebir aynıdır", () => {
    const cases: [
      number | undefined,
      string | undefined,
      string | undefined,
      string | undefined,
      string | undefined,
      string | undefined,
    ][] = [
      [undefined, undefined, undefined, undefined, undefined, undefined],
      [3600, "09:07", "Europe/Istanbul", "production", "24.11.0", "linux"],
      [3600, undefined, undefined, undefined, undefined, undefined],
      [undefined, "23:59", undefined, undefined, undefined, undefined],
      [undefined, undefined, "Europe/Istanbul", undefined, undefined, undefined],
      [undefined, undefined, undefined, "production", undefined, undefined],
      [undefined, undefined, undefined, undefined, "24.11.0", undefined],
      [undefined, undefined, undefined, undefined, undefined, "linux"],
      [Number.NaN, "09:07", "UTC", "", "", ""],
    ];
    for (const [uptime, clock, zone, environment, node, platform] of cases) {
      const withoutArch = formatAppVersionLabel("0.1.0", uptime, clock, zone, environment, node, platform);
      expect(formatAppVersionLabel("0.1.0", uptime, clock, zone, environment, node, platform, undefined)).toBe(
        withoutArch,
      );
      expect(formatAppVersionLabel("0.1.0", uptime, clock, zone, environment, node, platform, "")).toBe(withoutArch);
      expect(withoutArch).not.toContain("Mimari");
    }
    expect(
      formatAppVersionLabel("0.1.0", 3600, "09:07", "Europe/Istanbul", "production", "24.11.0", "linux", ""),
    ).toBe(
      "Sürüm 0.1.0 · 1 saattir çalışıyor · Sunucu saati 09:07 · Saat dilimi: Europe/Istanbul · Ortam: production · Node: 24.11.0 · Platform: linux",
    );
  });
});

describe("KVKK aydınlatma metni", () => {
  const text = (index: number): string => {
    const section = PRIVACY_NOTICE.sections[index]!;
    return [section.heading, ...section.paragraphs, ...(section.items ?? []), ...(section.closing ?? [])].join("\n");
  };

  it("tam olarak yedi bölüm, 1'den 7'ye numaralı başlıklarla", () => {
    expect(PRIVACY_NOTICE.path).toBe("/aydinlatma-metni");
    expect(PRIVACY_NOTICE.sections).toHaveLength(7);
    PRIVACY_NOTICE.sections.forEach((section, index) => {
      expect(section.heading.startsWith(`${index + 1}. `), section.heading).toBe(true);
    });
  });

  it("1 — veri sorumlusu bilgileri için doldurulacak alan taşır", () => {
    expect(text(0)).toMatch(/Veri sorumlusu/);
    expect(text(0)).toMatch(/\[Veri sorumlusunun unvanı\]/);
  });

  it("2 — işlenen veriler: ad soyad, ekip kullanıcı adları, plaka, çalışma ve para kayıtları", () => {
    const section = text(1);
    expect(section).toMatch(/Ad soyad/);
    expect(section).toMatch(/Ekip kullanıcı adları/);
    expect(section).toMatch(/plaka/i);
    expect(section).toMatch(/Çalışma kayıtları/);
    expect(section).toMatch(/Para kayıtları/);
  });

  it("3 ve 4 — amaçlar, toplama yöntemi ve hukuki sebep", () => {
    expect(text(2)).toMatch(/İşleme amaçları/);
    expect(text(2)).toMatch(/hasılat, gider, şoför payı/);
    expect(text(3)).toMatch(/Toplama yöntemi ve hukuki sebep/);
    expect(text(3)).toMatch(/KVKK m\.5\/2/);
  });

  it("5 — aktarım bölümü", () => {
    expect(text(4)).toMatch(/Aktarım/);
    expect(text(4)).toMatch(/satılmaz/);
  });

  it("6 — en az beş yıl saklama ve silme talebinde ad anonimleştirme; kayıtlar silinmez", () => {
    expect(text(5)).toMatch(/en az beş yıl/);
    expect(text(5)).toMatch(/adı anonimleştirilir/);
    expect(text(5)).toMatch(/silinmez/);
  });

  it("7 — KVKK m.11 hakları ve başvuru yolu", () => {
    expect(text(6)).toMatch(/KVKK m\.11/);
    expect(PRIVACY_NOTICE.sections[6]!.items?.length).toBeGreaterThanOrEqual(8);
    expect(text(6)).toMatch(/Başvurunu/);
    expect(text(6)).toMatch(/30 gün/);
  });
});

describe("KVKK ad anonimleştirme metinleri", () => {
  it("PERSON_ANONYMIZED kodu Türkçe metne çevrilir", () => {
    expect(getErrorMessage("PERSON_ANONYMIZED")).toBe("Bu kişinin adı anonimleştirildi; değiştirilemez.");
  });

  it("onay penceresi geri dönüşsüzlüğü ve kayıtların silinmediğini söyler", () => {
    expect(PERSON_ANONYMIZE_MESSAGES.action).toBe("Adı anonimleştir");
    expect(PERSON_ANONYMIZE_MESSAGES.dialogDescription("Ali Veli")).toMatch(/^Ali Veli adı kalıcı olarak/);
    expect(PERSON_ANONYMIZE_MESSAGES.dialogDescription("Ali Veli")).toMatch(/geri alınamaz/);
    expect(PERSON_ANONYMIZE_MESSAGES.dialogKeepsRecords).toMatch(/silinmez/);
  });
});
