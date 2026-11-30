/**
 * Uygulama sürümü: kök `package.json`'ın `version` alanı.
 *
 * Statik JSON import'u `next build` sırasında paketlenir; release arşivi ve
 * dev sunucusu, derlendikleri commit'in sürümünü taşır. Çalışma anında dosya
 * okunmaz: standalone `server.js` arşive chdir() eder ve oradaki
 * `package.json` Next'in kırpılmış kopyasıdır.
 *
 * YALNIZ SUNUCU: import tüm `package.json`'ı (script'ler, bağımlılıklar)
 * import eden parçaya gömer. Bu modül `"use client"` dosyalarından,
 * `src/app/_components` altından, istemcinin de yüklediği `messages.ts`'ten
 * ve `scripts/` altından import EDİLMEZ (düz Node ESM, import özniteliği
 * olmayan JSON import'unu reddeder). Dışarıya yalnız sürüm metni verilir.
 */
import packageJson from "../../package.json";

export const APP_VERSION: string = packageJson.version;
