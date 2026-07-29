import { describe, expect, it } from "vitest";

import { decrypt, encrypt, maskApiKey } from "./encryption";

describe("encryption", () => {
  it("round-trips a VG-WORT API key", () => {
    const secret = "abc123-vgwort-api-key";
    expect(decrypt(encrypt(secret))).toBe(secret);
  });

  it("produces a different ciphertext each time", () => {
    // A fresh IV per call means identical keys never look identical at rest.
    const secret = "same-input";
    expect(encrypt(secret)).not.toBe(encrypt(secret));
  });

  it("handles umlauts and emoji without corrupting them", () => {
    const secret = "Schlüssel-öäü-🔐";
    expect(decrypt(encrypt(secret))).toBe(secret);
  });

  it("rejects a tampered ciphertext instead of returning garbage", () => {
    const encrypted = encrypt("sensitive");
    const [iv, tag, data] = encrypted.split(":");
    const flipped = Buffer.from(data, "base64");
    flipped[0] ^= 0xff;

    expect(() =>
      decrypt(`${iv}:${tag}:${flipped.toString("base64")}`),
    ).toThrow();
  });

  it("rejects a tampered auth tag", () => {
    const encrypted = encrypt("sensitive");
    const [iv, , data] = encrypted.split(":");
    const fakeTag = Buffer.alloc(16, 1).toString("base64");

    expect(() => decrypt(`${iv}:${fakeTag}:${data}`)).toThrow();
  });

  it("rejects a malformed value", () => {
    expect(() => decrypt("not-encrypted")).toThrow(
      "Invalid encrypted value format",
    );
  });
});

describe("maskApiKey", () => {
  it("reveals only the last four characters", () => {
    expect(maskApiKey("supersecretkey1234")).toBe("••••1234");
  });

  it("hides short keys completely", () => {
    expect(maskApiKey("ab")).toBe("••••");
  });
});
