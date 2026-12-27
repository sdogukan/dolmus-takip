import type { Metadata } from "next";
import { LoginForm } from "../_components/login-form";
import { PrivacyNoticeLink } from "../_components/privacy-notice-link";
import { APP_VERSION } from "../../lib/app-version";
import {
  formatAppVersionLabel,
  LOGIN_HELP_TEXT,
  VEHICLE_FORGOT_PASSWORD_TEXT,
  VEHICLE_LOGIN_RESULT_MESSAGES,
} from "../../lib/messages";
import { readReadyVersionInfo } from "./ready-uptime";

/**
 * /giris — araç girişi (giriş gerektirmeyen sayfa). T1.2 ADIM 2/2, S1.2;
 * T1.3 ADIM 2/2 (ortak `LoginForm` bileşenine taşındı — bkz.
 * `../_components/login-form.tsx` üst notu).
 *
 * Bu sayfa KASITLI olarak zaten geçerli bir oturumu olan ziyaretçiyi
 * otomatik yönlendirmez: "oturum yoksa araç girişine, geçerli oturum varsa
 * ilgili ana ekrana" yönlendirme kuralı yalnız kök adrese ('/') aittir
 * (bkz. `../page.tsx`) — /giris için AYRICA bir yönlendirme kuralı YOKTUR.
 * Bu bir eksiklik DEĞİL, kapsamın dışında bırakılan bir UX
 * iyileştirmesidir (bu paketin open_issues'ında not edilmiştir).
 */
export const metadata: Metadata = {
  title: "Giriş — Dolmuş Takip",
  description: "Plaka ve şifreyle araç girişi.",
};

export default async function GirisPage() {
  const { uptimeSeconds, serverClock, timeZone, environment, nodeVersion, osPlatform, arch } =
    await readReadyVersionInfo();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[30rem] flex-col justify-center gap-4 px-4 sm:px-6 py-10">
      <LoginForm
        heading="Dolmuş Takip"
        subheading="Günlük hesabını kolayca kaydet"
        helpText={LOGIN_HELP_TEXT}
        forgotPasswordText={VEHICLE_FORGOT_PASSWORD_TEXT}
        endpoint="/api/v1/auth/vehicle-login"
        identifierField={{
          id: "plate",
          name: "plate",
          label: "Plaka",
          inputMode: "text",
          autoCapitalize: "characters",
          autoComplete: "username",
          autoCorrect: "off",
          spellCheck: false,
        }}
        invalidCredentialsMessage={VEHICLE_LOGIN_RESULT_MESSAGES.invalidCredentials}
        rateLimitedMessage={VEHICLE_LOGIN_RESULT_MESSAGES.rateLimited}
        hashQueueFullMessage={VEHICLE_LOGIN_RESULT_MESSAGES.hashQueueFull}
        redirectPathByRole={{ owner: "/sahip" }}
        defaultRedirectPath="/sofor"
      />
      <PrivacyNoticeLink />
      {/* Sunucu bileşeni: istemciye yalnız sürüm metni gider, package.json değil. */}
      <p className="ds-hint text-center">
        {formatAppVersionLabel(
          APP_VERSION,
          uptimeSeconds,
          serverClock,
          timeZone,
          environment,
          nodeVersion,
          osPlatform,
          arch,
        )}
      </p>
    </main>
  );
}
