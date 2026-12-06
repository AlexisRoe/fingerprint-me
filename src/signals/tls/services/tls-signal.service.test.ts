import { describe, expect, it } from "vitest";
import { INFO_GERMAN_HOME_LINE } from "@/server-info/fixtures/info.fixtures";
import type { InfoResponse } from "@/shared/types/api.types";
import { collectTls } from "@/signals/tls/services/tls-signal.service";

/** A context whose server answered `info`. */
const context = (info: InfoResponse | null) => ({ serverInfo: async () => info });

describe("collectTls", () => {
  it("reads TLS and HTTP versions and the handshake hashes", async () => {
    const reading = await collectTls(context(INFO_GERMAN_HOME_LINE));

    expect(reading.status === "ok" && reading.summary).toEqual({
      key: "tls",
      params: { tls: "TLSv1.3", http: "HTTP/3" },
    });
    expect(reading.status === "ok" && reading.value).toMatchObject({
      tlsCipher: "AEAD-AES128-GCM-SHA256",
      tlsClientExtensionsSha1Le: "u4wtEMFQBY18l3BzHAvORm+KGRw=",
      ja3Hash: null,
      ja4: null,
    });
  });

  it("includes JA3 and JA4 where Bot Management provides them", async () => {
    const info: InfoResponse = {
      ...INFO_GERMAN_HOME_LINE,
      botManagement: { score: 90, verifiedBot: false, ja3Hash: "773906b0", ja4: "t13d1516h2" },
    };

    const reading = await collectTls(context(info));

    expect(reading.status === "ok" && reading.value).toMatchObject({
      ja3Hash: "773906b0",
      ja4: "t13d1516h2",
    });
  });

  it("shows a question mark for an unknown HTTP version", async () => {
    const info = {
      ...INFO_GERMAN_HOME_LINE,
      connection: { ...INFO_GERMAN_HOME_LINE.connection, httpProtocol: null },
    };

    const reading = await collectTls(context(info));

    expect(reading.status === "ok" && reading.summary.params?.http).toBe("?");
  });

  it("is unsupported without TLS", async () => {
    const info = {
      ...INFO_GERMAN_HOME_LINE,
      connection: { ...INFO_GERMAN_HOME_LINE.connection, tlsVersion: null },
    };

    await expect(collectTls(context(info))).resolves.toEqual({ status: "unsupported" });
  });

  it("fails when the server could not be asked", async () => {
    await expect(collectTls(context(null))).resolves.toEqual({ status: "failed" });
  });
});
