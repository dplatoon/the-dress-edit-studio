import { afterEach, describe, expect, it, vi } from "vitest";

import { streamImage } from "@/lib/stream-image";

describe("streamImage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does not send a second generation request when a stream returns no events", async () => {
    const emptyBody = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.close();
      },
    });
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(emptyBody, { status: 200, headers: { "content-type": "text/event-stream" } }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(streamImage("/api/try-on", new FormData(), () => {})).rejects.toThrow(
      "The image service returned no try-on preview.",
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});