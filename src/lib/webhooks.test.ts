import { describe, expect, it } from "vitest";

import {
  generateWebhookSecret,
  signPayload,
  verifySignature,
} from "./webhooks";

const SECRET = "whsec_test_secret";
const BODY = JSON.stringify({ event: "text.reported", data: { id: "abc" } });

describe("webhook signatures", () => {
  it("accepts a signature it produced itself", () => {
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signPayload(SECRET, BODY, timestamp);

    expect(
      verifySignature({
        secret: SECRET,
        body: BODY,
        timestampSeconds: timestamp,
        signature,
      }),
    ).toBe(true);
  });

  it("rejects a signature made with a different secret", () => {
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signPayload("whsec_other", BODY, timestamp);

    expect(
      verifySignature({
        secret: SECRET,
        body: BODY,
        timestampSeconds: timestamp,
        signature,
      }),
    ).toBe(false);
  });

  it("rejects a modified body", () => {
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signPayload(SECRET, BODY, timestamp);

    expect(
      verifySignature({
        secret: SECRET,
        body: BODY.replace("abc", "xyz"),
        timestampSeconds: timestamp,
        signature,
      }),
    ).toBe(false);
  });

  it("rejects a replayed request outside the tolerance window", () => {
    // Binding the timestamp into the signed payload is what stops replays.
    const old = Math.floor(Date.now() / 1000) - 600;
    const signature = signPayload(SECRET, BODY, old);

    expect(
      verifySignature({
        secret: SECRET,
        body: BODY,
        timestampSeconds: old,
        signature,
      }),
    ).toBe(false);
  });

  it("accepts a slightly delayed request inside the tolerance", () => {
    const recent = Math.floor(Date.now() / 1000) - 60;
    const signature = signPayload(SECRET, BODY, recent);

    expect(
      verifySignature({
        secret: SECRET,
        body: BODY,
        timestampSeconds: recent,
        signature,
      }),
    ).toBe(true);
  });

  it("does not crash on a signature of a different length", () => {
    const timestamp = Math.floor(Date.now() / 1000);
    expect(
      verifySignature({
        secret: SECRET,
        body: BODY,
        timestampSeconds: timestamp,
        signature: "short",
      }),
    ).toBe(false);
  });
});

describe("generateWebhookSecret", () => {
  it("uses a recognisable prefix and is unique per call", () => {
    const a = generateWebhookSecret();
    const b = generateWebhookSecret();

    expect(a.startsWith("whsec_")).toBe(true);
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThan(30);
  });
});
