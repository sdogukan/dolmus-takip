import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { APP_VERSION } from "./app-version";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

function listSourceFiles(dir: string): string[] {
  return readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : listSourceFiles(rel);
    return /\.(ts|tsx|mts)$/.test(entry.name) ? [rel] : [];
  });
}

/** `app-version` modülünü (göreli veya `@/lib/` yoluyla) import eden dosyalar. */
function importersOfAppVersion(): string[] {
  const importPattern = /(?:from\s+|import\s*\(\s*)["'](?:[^"']*\/)?lib\/app-version(?:\.ts)?["']/;
  return [...listSourceFiles("src"), ...listSourceFiles("scripts")].filter(
    (rel) => !rel.endsWith(".test.ts") && importPattern.test(readFileSync(path.join(ROOT, rel), "utf8")),
  );
}

describe("APP_VERSION", () => {
  it("kök package.json'ın version alanına eşittir (dosyadan bağımsız okunur)", () => {
    const manifest = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8"));
    expect(typeof manifest.version).toBe("string");
    expect(manifest.version.length).toBeGreaterThan(0);
    expect(APP_VERSION).toBe(manifest.version);
  });

  it("yalnız sunucu dosyalarından import edilir (istemci, _components, src/lib ve scripts dışı)", () => {
    const importers = importersOfAppVersion();
    expect(importers).toContain("src/app/api/v1/health/ready/route.ts");
    expect(importers).toContain("src/app/giris/page.tsx");
    for (const rel of importers) {
      const source = readFileSync(path.join(ROOT, rel), "utf8");
      expect(source, rel).not.toMatch(/^\s*["']use client["']/m);
      expect(rel.startsWith("src/app/_components/"), rel).toBe(false);
      // src/lib istemci bileşenleriyle (ör. messages.ts → LoginForm) ve Node
      // script'leriyle paylaşılır; tam manifest oradan tarayıcıya sızabilir.
      expect(rel.startsWith("src/lib/"), rel).toBe(false);
      expect(rel.startsWith("scripts/"), rel).toBe(false);
    }
  });
});
