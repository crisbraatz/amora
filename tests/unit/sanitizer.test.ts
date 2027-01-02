import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sanitizeJsonValue, sanitizeText } from "../../src/core/security/sanitizer.js";

await describe("sanitizer", async () => {
  await it("redacts high-confidence tokens, keys, JWTs, headers, and URL passwords", () => {
    const input = [
      "-----BEGIN RSA PRIVATE KEY-----\nMIIEpAIBAAKCAQEAtest\n-----END RSA PRIVATE KEY-----",
      "token=ghp_1234567890abcdefghij1234567890",
      "Authorization: Bearer supersecretbearertoken12345",
      "postgres://admin:S3cretP@ssw0rd@db.internal:5432/app",
      "API_KEY=real_live_secret_value_998877",
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U",
    ].join("\n");

    const res = sanitizeText(input);
    assert.equal(res.redactedCount, 6);
    assert.ok(!res.text.includes("ghp_1234567890"));
    assert.ok(!res.text.includes("supersecretbearertoken12345"));
    assert.ok(!res.text.includes("S3cretP@ssw0rd"));
    assert.ok(!res.text.includes("real_live_secret_value_998877"));
    assert.ok(!res.text.includes("MIIEpAIBAAKCAQEAtest"));
    assert.ok(res.text.includes("[REDACTED:PRIVATE_KEY]"));
    assert.ok(res.text.includes("[REDACTED:TOKEN]"));
    assert.ok(res.text.includes("[REDACTED:JWT]"));
  });

  await it("redacts extended provider tokens and standalone Bearer credentials", () => {
    const fakeStripeRestricted = ["rk", "live", "abcdefghijklmnopqrstuvwxyz123456"].join("_");
    const fakeNpm = ["npm", "abcdefghijklmnopqrstuvwxyz1234567890"].join("_");
    const fakePypi = ["pypi", "AgEIcHlwaS5vcmcCJDEyMzQ1Njc4OTA"].join("-");
    const fakeHf = ["hf", "abcdefghijklmnopqrstuvwxyz1234567890"].join("_");
    const fakeGitlab = ["glpat", "abcdefghijklmnopqrstuvwx"].join("-");
    const input = [
      fakeStripeRestricted,
      fakeNpm,
      fakePypi,
      fakeHf,
      fakeGitlab,
      "Used Bearer standalone_secret_token_9876543210 in curl",
    ].join("\n");

    const res = sanitizeText(input);
    assert.equal(res.redactedCount, 6);
    assert.ok(!res.text.includes(fakeStripeRestricted));
    assert.ok(!res.text.includes(fakeNpm));
    assert.ok(!res.text.includes(fakePypi));
    assert.ok(!res.text.includes(fakeHf));
    assert.ok(!res.text.includes(fakeGitlab));
    assert.ok(!res.text.includes("standalone_secret_token_9876543210"));
  });

  await it("preserves documentation placeholders and recursively sanitizes JSON objects", () => {
    const safe = sanitizeText("API_KEY=<YOUR_API_KEY> and PASSWORD=${DB_PASSWORD}");
    assert.equal(safe.redactedCount, 0);

    const obj = sanitizeJsonValue({
      summary: "Used sk-proj-abcdefghijklmnopqrstuvwx99",
      nested: [{ note: "clean text" }],
    });
    assert.equal(obj.redactedCount, 1);
    assert.equal(obj.value.summary, "Used [REDACTED:TOKEN]");
    assert.equal(obj.value.nested[0]?.note, "clean text");
  });
});
