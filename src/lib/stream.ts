/**
 * Streaming: runs the desk and streams each agent step to the browser as newline-delimited
 * JSON, with a heartbeat, cancellation and a safe error path.
 */
import { ResearchDesk } from "./agents/desk";
import type { LanguageModel } from "./agents/llm";
import { gatherDocuments } from "./data/market";
import type { MarketDataProvider } from "./data/provider";
import { findStock } from "./data/universe";
import type { AnalyzeRequest } from "./requests";
import type { Analysis, DeskEvent } from "./types";

/** One line of the streamed answer (newline-delimited JSON). */
export type StreamMessage =
  | { type: "event"; event: DeskEvent }
  | { type: "result"; analysis: Analysis }
  | { type: "error"; message: string }
  | { type: "ping" };

const HEARTBEAT_MS = 5_000;
const encoder = new TextEncoder();

/**
 * Runs the desk and streams each agent step as it happens, then the final analysis.
 * A heartbeat keeps quiet connections open; if the browser leaves, the agents stop.
 */
export function analysisStream(
  request: AnalyzeRequest,
  model: LanguageModel | null,
  provider: MarketDataProvider,
): ReadableStream<Uint8Array> {
  const abort = new AbortController();
  let closed = false;
  return new ReadableStream({
    async start(controller) {
      const send = (message: StreamMessage) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(message)}\n`));
        } catch {
          closed = true;
        }
      };
      const heartbeat = setInterval(() => send({ type: "ping" }), HEARTBEAT_MS);
      try {
        const stock = findStock(request.symbol);
        if (!stock) throw new Error("Unknown stock.");
        send({
          type: "event",
          event: {
            agent: "Data",
            status: "working",
            message: `Fetching live NSE data for ${stock.symbol}…`,
          },
        });
        const pack = await gatherDocuments(stock, provider, request.feed);
        send({
          type: "event",
          event: {
            agent: "Data",
            status: pack.mode === "live" ? "done" : "warning",
            message:
              pack.mode === "live"
                ? `Loaded ${pack.docs.length} sources.`
                : "Live data unavailable: using labelled sample data.",
          },
        });
        const desk = new ResearchDesk(
          model,
          (event) => send({ type: "event", event }),
          abort.signal,
        );
        send({ type: "result", analysis: await desk.analyse(stock, pack) });
      } catch (error) {
        console.error("Analysis failed:", error);
        send({
          type: "error",
          message: "The desk could not finish this analysis. Please try again.",
        });
      } finally {
        clearInterval(heartbeat);
        if (!closed) {
          closed = true;
          controller.close();
        }
      }
    },
    cancel() {
      closed = true;
      abort.abort();
    },
  });
}
