/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { parseDeletionRequest } = require("../lib/account-deletion/contract.ts");
const { createDeletionHandlers } = require("../lib/account-deletion/handler.ts");
const { createDeletionRateLimit } = require("../lib/account-deletion/rate-limit.ts");
const { getDeletionConfig } = require("../lib/account-deletion/config.ts");
const nodemailer = require("nodemailer");
const { sendDeletionRequest } = require("../lib/account-deletion/mail.ts");

const payload = { accountType: "driver", phone: "+216 20 000 000", locale: "ar", confirmDeletion: true };
const config = () => ({ ready: true, processingDays: 7 });
const request = (body = payload, options = {}) => new Request("https://www.carnaapp.com/user-ms/v1/user/account-deletion-requests", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), ...options,
});
const handlers = (overrides = {}) => createDeletionHandlers({ config, save: async () => {}, send: async () => {}, allow: () => true, ...overrides });

for (const accountType of ["passenger", "driver", "both"]) {
  for (const locale of ["en", "ar", "fr"]) test(`accepts ${accountType} / ${locale} without optional fields`, async () => {
    let sent;
    const api = handlers({ send: async (...args) => { sent = args; } });
    const response = await api.POST(request({ ...payload, accountType, locale }));
    assert.equal(response.status, 202);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const result = await response.json();
    assert.equal(result.data.state, "REQUESTED");
    assert.equal(result.data.identityVerified, false);
    assert.equal(result.data.processingDays, 7);
    assert.equal(result.data.requestId, sent[1]);
    assert.equal(sent[0].phone, "+21620000000");
    assert.equal(sent[0].accountType, accountType);
    assert.equal(sent[0].locale, locale);
    assert.equal("phone" in result.data, false);
  });
}

test("normalizes Arabic digits and accepts international codes without imposing a country", () => {
  for (const phone of ["+٩٦٣ ٩٤٤ ١٢٣ ٤٥٦", "+۹۶۳ ۹۴۴ ۱۲۳ ۴۵۶", "+963 (944) 123-456"]) {
    assert.equal(parseDeletionRequest({ ...payload, phone }).phone, "+963944123456");
  }
  for (const phone of ["+962790000000", "+33123456789", "+15555550123"]) assert.ok(parseDeletionRequest({ ...payload, phone }));
});

for (const [name, patch] of Object.entries({
  "missing consent": { confirmDeletion: false }, "string consent": { confirmDeletion: "true" },
  "unknown scope": { accountType: "admin" }, "unsupported locale": { locale: "de" },
  "local phone": { phone: "0944123456" }, "too short phone": { phone: "+963" },
  "too long phone": { phone: "+1234567890123456" }, "phone object": { phone: {} },
  "email injection": { email: "a@example.com\r\nBcc: victim@example.com" },
  "multiple email recipients": { email: "a@example.com,b@example.com" },
  "reason object": { reason: {} }, "oversized reason": { reason: "x".repeat(2001) },
  "honeypot": { website: "spam.example" }, "control character": { reason: "\u0000" },
})) test(`rejects ${name} without delivery`, async () => {
  let called = false;
  const api = handlers({ send: async () => { called = true; } });
  assert.equal((await api.POST(request({ ...payload, ...patch }))).status, 400);
  assert.equal(called, false);
});

test("malformed, non-object and oversized payloads fail before delivery", async () => {
  const api = handlers({ send: async () => assert.fail("must not send") });
  assert.equal((await api.POST(request(null))).status, 400);
  assert.equal((await api.POST(request([]))).status, 400);
  assert.equal((await api.POST(request(payload, { body: "{" }))).status, 400);
  assert.equal((await api.POST(request(payload, { body: "x".repeat(12289) }))).status, 413);
  assert.equal((await api.POST(request(payload, { headers: { "content-type": "text/plain" } }))).status, 415);
});

test("chunked bodies cannot bypass the byte limit", async () => {
  const body = new ReadableStream({ start(controller) {
    controller.enqueue(new Uint8Array(8000)); controller.enqueue(new Uint8Array(8000)); controller.close();
  } });
  const response = await handlers().POST(request(payload, { body, duplex: "half" }));
  assert.equal(response.status, 413);
});

test("allows same-origin browsers and native requests; rejects third-party origins", async () => {
  const api = handlers();
  assert.equal((await api.POST(request())).status, 202);
  assert.equal((await api.POST(request(payload, { headers: { "content-type": "application/json", origin: "https://www.carnaapp.com" } }))).status, 202);
  assert.equal((await api.POST(request(payload, { headers: { "content-type": "application/json", origin: "https://attacker.example" } }))).status, 403);
});

test("unconfigured intake reports unavailable and cannot claim success", async () => {
  const api = handlers({ config: () => ({ ready: false, processingDays: 7 }), send: async () => assert.fail("must not send") });
  const metadata = await api.GET();
  assert.equal(metadata.headers.get("cache-control"), "no-store");
  assert.equal((await metadata.json()).data.available, false);
  assert.equal((await api.POST(request())).status, 503);
});

test("waits for notification attempt; stored requests remain accepted when email fails", async (t) => {
  let complete;
  let returned = false;
  const delivery = new Promise((resolve) => { complete = resolve; });
  const pending = handlers({ send: () => delivery }).POST(request()).then((response) => { returned = true; return response; });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(returned, false);
  complete();
  assert.equal((await pending).status, 202);
  t.mock.method(console, "error", () => {});
  const failed = await handlers({ send: async () => { throw new Error("secret SMTP data"); } }).POST(request());
  assert.equal(failed.status, 202);
  const body = await failed.text();
  assert.match(body, /REQUESTED/);
  assert.doesNotMatch(body, /secret/);
});

test("rate limits repeated normalized phones and expires the window", async () => {
  const allow = createDeletionRateLimit();
  const api = handlers({ allow: (phone) => allow(phone, 1000) });
  for (let i = 0; i < 3; i++) assert.equal((await api.POST(request())).status, 202);
  const response = await api.POST(request({ ...payload, phone: "+21620000000" }));
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "900");
  assert.equal(allow("+21620000000", 901001), true);
});

test("global limiter bounds sends across different numbers", () => {
  const allow = createDeletionRateLimit();
  for (let i = 0; i < 30; i++) assert.equal(allow(`+15555550${i}`, 1000), true);
  assert.equal(allow("+15555559999", 1000), false);
  assert.equal(allow("+15555559999", 61001), true);
});

test("configuration uses owner-approved recipient and seven-day commitment", () => {
  const env = { EMAIL_HOST: "smtp.example.com", EMAIL_PORT: "465", EMAIL_USER: "sender@carnaapp.com", EMAIL_PASS: "test", EMAIL_TO: "unrelated@example.com", BLOB_READ_WRITE_TOKEN: "test-token" };
  assert.equal(getDeletionConfig(env).to, "info@carnaapp.com");
  assert.equal(getDeletionConfig(env).processingDays, 7);
  assert.equal(getDeletionConfig(env).ready, true);
  assert.equal(getDeletionConfig({ ...env, EMAIL_PASS: "" }).mailReady, false);
  assert.equal(getDeletionConfig({ ...env, EMAIL_PORT: "NaN" }).mailReady, false);
  assert.equal(getDeletionConfig({ ...env, ACCOUNT_DELETION_EMAIL_TO: "a@example.com,b@example.com" }).mailReady, false);
});

test("SMTP sends fixed recipient plain text, preserves scope and confirms recipient acceptance", async (t) => {
  const originalEnv = { ...process.env };
  Object.assign(process.env, { EMAIL_HOST: "smtp.example.com", EMAIL_PORT: "465", EMAIL_USER: "sender@carnaapp.com", EMAIL_PASS: "test", ACCOUNT_DELETION_EMAIL_TO: "info@carnaapp.com" });
  t.after(() => { process.env = originalEnv; });
  let message, options, closed = 0;
  const sendMail = t.mock.fn(async (mail) => { message = mail; return { accepted: ["info@carnaapp.com"], rejected: [] }; });
  t.mock.method(nodemailer, "createTransport", (config) => {
    options = config; return { sendMail, close: () => { closed++; } };
  });
  await sendDeletionRequest(parseDeletionRequest({ ...payload, email: "unverified@example.com", reason: "<script>alert(1)</script>" }), "ref-test", "2026-09-15T00:00:00Z");
  assert.equal(options.secure, true);
  assert.equal(options.disableFileAccess, true);
  assert.equal(message.to, "info@carnaapp.com");
  assert.equal(message.html, undefined);
  assert.equal(message.replyTo, undefined);
  assert.equal(message.cc, undefined);
  assert.match(message.subject, /driver/);
  assert.match(message.text, /ALREADY associated/);
  assert.match(message.text, /Setting DISABLED is not completion/);
  assert.match(message.text, /7 calendar days/);
  assert.equal(closed, 1);
  sendMail.mock.mockImplementation(async () => ({ accepted: [], rejected: ["info@carnaapp.com"] }));
  await assert.rejects(sendDeletionRequest(parseDeletionRequest(payload), "ref", "now"));
  assert.equal(closed, 2);
  sendMail.mock.mockImplementation(async () => { throw new Error("SMTP offline"); });
  await assert.rejects(sendDeletionRequest(parseDeletionRequest(payload), "ref", "now"));
  assert.equal(closed, 3);
});
