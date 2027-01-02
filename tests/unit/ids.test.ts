import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  generateClaimToken,
  generateSessionId,
  generateShortId,
  toSlug,
} from "../../src/core/ids.js";

await describe("ids", async () => {
  await it("generates lowercase non-sequential short IDs and validates bounds", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 50; i += 1) {
      const id = generateShortId(4);
      assert.match(id, /^[a-z0-9]{4}$/);
      seen.add(id);
    }
    assert.ok(seen.size > 40, "Short IDs should have high entropy");

    const id6 = generateShortId(6);
    assert.match(id6, /^[a-z0-9]{6}$/);

    assert.throws(() => generateShortId(2), RangeError);
    assert.throws(() => generateShortId(20), RangeError);
  });

  await it("generates time-sortable session IDs and 32-char hex claim tokens", () => {
    const earlier = generateSessionId(1_700_000_000_000);
    const later = generateSessionId(1_700_000_005_000);
    assert.match(earlier, /^sess-[0-9a-z]{10}-[0-9a-z]{8}$/);
    assert.ok(earlier < later, "Session IDs should sort chronologically");

    const token = generateClaimToken();
    assert.match(token, /^[0-9a-f]{32}$/);
  });

  await it("normalizes arbitrary labels into safe ASCII kebab-case slugs", () => {
    assert.equal(toSlug("Autenticação OAuth 2.0 + PKCE!"), "autenticacao-oauth-2-0-pkce");
    assert.equal(toSlug("   "), "item");
    assert.equal(toSlug("a".repeat(80), 20).length, 20);
  });
});
