/** Splits a growing text buffer into complete JSON lines and the unfinished remainder. */
export function splitLines(buffer: string): { lines: unknown[]; rest: string } {
  const parts = buffer.split("\n");
  const rest = parts.pop() ?? "";
  const lines = parts.filter((line) => line.trim()).map((line) => JSON.parse(line) as unknown);
  return { lines, rest };
}

/** Reads a newline-delimited JSON stream, calling `onLine` for each message as it arrives. */
export async function readLines(
  body: ReadableStream<Uint8Array>,
  onLine: (line: unknown) => void,
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const { lines, rest } = splitLines(buffer);
    buffer = rest;
    lines.forEach(onLine);
  }
  splitLines(`${buffer}\n`).lines.forEach(onLine);
}
