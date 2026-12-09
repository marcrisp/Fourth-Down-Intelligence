import { describe, expect, it, vi } from "vitest";
import { fetchText, FetchError } from "./http";

const res = (status: number, body = "", headers: Record<string, string> = {}) =>
  new Response(body, { status, headers });
const noSleep = async () => {};

describe("fetchText", () => {
  it("retries 5xx then succeeds", async () => {
    const f = vi.fn().mockResolvedValueOnce(res(503)).mockResolvedValueOnce(res(200, "ok"));
    await expect(fetchText("https://x", { fetchImpl: f, sleep: noSleep })).resolves.toBe("ok");
    expect(f).toHaveBeenCalledTimes(2);
  });
  it("does not retry a 404", async () => {
    const f = vi.fn().mockResolvedValue(res(404));
    await expect(fetchText("https://x", { fetchImpl: f, sleep: noSleep })).rejects.toBeInstanceOf(FetchError);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("honours Retry-After on 429", async () => {
    const sleep = vi.fn(noSleep);
    const f = vi.fn().mockResolvedValueOnce(res(429, "", { "retry-after": "7" })).mockResolvedValueOnce(res(200, "ok"));
    await fetchText("https://x", { fetchImpl: f, sleep });
    expect(sleep).toHaveBeenCalledWith(7000);
  });
  it("gives up after the retry budget", async () => {
    const f = vi.fn().mockRejectedValue(new TypeError("network down"));
    await expect(fetchText("https://x", { fetchImpl: f, sleep: noSleep, retries: 2 })).rejects.toThrow("network down");
    expect(f).toHaveBeenCalledTimes(3);
  });
});
