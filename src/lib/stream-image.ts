import { createParser } from "eventsource-parser";
import { flushSync } from "react-dom";

type ImagePayload = {
  type?: string;
  b64_json?: string;
  message?: string;
  error?: { message?: string };
};

async function responseError(response: Response): Promise<string> {
  const body = await response.text().catch(() => "");
  let message = body;

  try {
    const payload = JSON.parse(body) as ImagePayload;
    message = payload.error?.message ?? payload.message ?? body;
  } catch {
    message = body;
  }

  return `Try-on failed (${response.status})${message ? `: ${message}` : ""}`;
}

export async function streamImage(
  endpoint: string,
  input: FormData,
  onFrame: (dataUrl: string, isFinal: boolean) => void,
): Promise<void> {
  const send = (stream: boolean) => {
    const form = new FormData();
    input.forEach((value, name) => form.append(name, value));
    form.set("stream", String(stream));
    if (!stream) form.delete("partial_images");
    return fetch(endpoint, { method: "POST", body: form });
  };

  const response = await send(true);
  if (!response.ok || !response.body) throw new Error(await responseError(response));

  let sawCompleted = false;
  let sawAnyEvent = false;
  let streamError: string | undefined;
  const parser = createParser({
    onEvent(event) {
      let payload: ImagePayload | undefined;
      try {
        payload = JSON.parse(event.data) as ImagePayload;
      } catch {
        payload = undefined;
      }

      if (event.event === "error" || payload?.type === "error") {
        sawAnyEvent = true;
        streamError = payload?.error?.message ?? payload?.message ?? "Try-on image generation failed.";
        return;
      }

      const type = event.event || payload?.type;
      if (
        type !== "image_generation.partial_image" &&
        type !== "image_generation.completed" &&
        type !== "image_edit.partial_image" &&
        type !== "image_edit.completed"
      ) {
        return;
      }

      sawAnyEvent = true;
      if (!payload?.b64_json) {
        streamError = "The image service returned an empty preview.";
        return;
      }

      const isFinal = type === "image_generation.completed" || type === "image_edit.completed";
      flushSync(() => onFrame(`data:image/png;base64,${payload.b64_json}`, isFinal));
      if (isFinal) sawCompleted = true;
    },
  });

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  try {
    while (true) {
      let chunk: ReadableStreamReadResult<string>;
      try {
        chunk = await reader.read();
      } catch (error) {
        if (sawAnyEvent || (error instanceof Error && error.name === "AbortError")) throw error;
        break;
      }
      if (chunk.done) break;
      parser.feed(chunk.value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }

  if (streamError) throw new Error(streamError);
  if (!sawAnyEvent) {
    const replay = await send(false);
    if (!replay.ok) throw new Error(await responseError(replay));
    const payload = (await replay.json()) as { data?: Array<{ b64_json?: string }> };
    const base64 = payload.data?.[0]?.b64_json;
    if (!base64) throw new Error("The image service returned no try-on image.");
    onFrame(`data:image/png;base64,${base64}`, true);
    return;
  }

  if (!sawCompleted) throw new Error("Try-on ended before the finished image arrived.");
}