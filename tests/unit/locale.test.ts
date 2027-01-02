import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { detectOsLocale, normalizeLocaleTag } from "../../src/core/locale.js";

await describe("deterministic OS locale detection", async () => {
  await it("normalizes POSIX, macOS, and BCP-47 locale tags and ignores C/POSIX", () => {
    assert.equal(normalizeLocaleTag("pt_BR.UTF-8"), "pt-BR");
    assert.equal(normalizeLocaleTag("es_ES@euro"), "es-ES");
    assert.equal(normalizeLocaleTag("en-US"), "en-US");
    assert.equal(normalizeLocaleTag("zh_Hans_CN.UTF-8"), "zh-Hans-CN");
    assert.equal(normalizeLocaleTag("fr"), "fr");
    assert.equal(normalizeLocaleTag("C"), null);
    assert.equal(normalizeLocaleTag("C.UTF-8"), null);
    assert.equal(normalizeLocaleTag("POSIX"), null);
    assert.equal(normalizeLocaleTag(""), null);
  });

  await it("applies deterministic precedence: env -> macOS AppleLocale -> Intl -> en-US", () => {
    assert.equal(
      detectOsLocale({
        env: { LC_ALL: "pt_BR.UTF-8", LANG: "en_US.UTF-8" },
        platform: "linux",
        intlLocale: "fr-FR",
      }),
      "pt-BR",
    );

    assert.equal(
      detectOsLocale({
        env: { LC_ALL: "C.UTF-8", LANG: "es_AR.UTF-8" },
        platform: "linux",
        intlLocale: "en-US",
      }),
      "es-AR",
    );

    assert.equal(
      detectOsLocale({
        env: { LANG: "POSIX" },
        platform: "darwin",
        macAppleLocale: () => "pt_BR",
        intlLocale: "en-US",
      }),
      "pt-BR",
    );

    assert.equal(
      detectOsLocale({
        env: {},
        platform: "win32",
        intlLocale: "de-DE",
      }),
      "de-DE",
    );

    assert.equal(
      detectOsLocale({
        env: {},
        platform: "linux",
        intlLocale: "C",
      }),
      "en-US",
    );
  });
});
