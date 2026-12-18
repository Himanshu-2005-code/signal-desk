import { TtlCache } from "@/lib/cache";
import type { MarketDataProvider, Quote } from "@/lib/data/provider";
import { SampleProvider } from "@/lib/data/sample";
import { BENCHMARK, UNIVERSE } from "@/lib/data/universe";
import { YahooProvider } from "@/lib/data/yahoo";
import { clientKey, RateLimiter } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const SPARK_POINTS = 30;
const BOARD_TTL_MS = 45_000;

export interface MarketRow {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  change: number;
  changePercent: number;
  currency?: string;
  spark: number[];
}

export interface MarketsBoard {
  mode: "live" | "sample";
  asOf: string;
  marketState: string;
  benchmark: Omit<MarketRow, "sector">;
  rows: MarketRow[];
}

const limiter = new RateLimiter(40, 60_000);
const cache = new TtlCache<MarketsBoard>(1, BOARD_TTL_MS);
const live = new YahooProvider();
const sample = new SampleProvider();

const ALL_SYMBOLS = [BENCHMARK.symbol, ...UNIVERSE.map((stock) => stock.symbol)];

function toBenchmark(quote: Quote | undefined, spark: number[]): MarketsBoard["benchmark"] {
  return {
    symbol: BENCHMARK.symbol,
    name: BENCHMARK.name,
    price: quote?.price ?? 0,
    change: quote?.change ?? 0,
    changePercent: quote?.changePercent ?? 0,
    currency: quote?.currency,
    spark,
  };
}

/** Recent closes for a sparkline; never throws, so one bad symbol can't break the board. */
async function spark(provider: MarketDataProvider, symbol: string): Promise<number[]> {
  try {
    const prices = await provider.prices(symbol);
    return prices.slice(-SPARK_POINTS).map((point) => point.close);
  } catch {
    return [];
  }
}

async function buildBoard(provider: MarketDataProvider): Promise<MarketsBoard> {
  const quotes = await provider.quotes(ALL_SYMBOLS);
  if (quotes.length === 0) throw new Error("no quotes returned");

  const bySymbol = new Map<string, Quote>(quotes.map((quote) => [quote.symbol, quote]));
  const sparks = await Promise.all(ALL_SYMBOLS.map((symbol) => spark(provider, symbol)));
  const sparkBySymbol = new Map(ALL_SYMBOLS.map((symbol, index) => [symbol, sparks[index] ?? []]));

  const rows: MarketRow[] = UNIVERSE.flatMap((stock) => {
    const quote = bySymbol.get(stock.symbol);
    if (!quote) return [];
    return [
      {
        symbol: stock.symbol,
        name: stock.name,
        sector: stock.sector,
        price: quote.price,
        change: quote.change,
        changePercent: quote.changePercent,
        currency: quote.currency,
        spark: sparkBySymbol.get(stock.symbol) ?? [],
      },
    ];
  });

  const benchQuote = bySymbol.get(BENCHMARK.symbol);
  const benchmark = toBenchmark(benchQuote, sparkBySymbol.get(BENCHMARK.symbol) ?? []);

  return {
    mode: provider.mode,
    asOf: new Date().toISOString(),
    marketState: benchQuote?.marketState ?? "CLOSED",
    benchmark,
    rows,
  };
}

/** Live NSE board for the markets view. Falls back to sample data so the page always renders. */
export async function GET(request: Request): Promise<Response> {
  if (!limiter.allow(clientKey(request.headers))) {
    return Response.json({ error: "Too many requests. Wait a minute." }, { status: 429 });
  }

  const cached = cache.get("board");
  if (cached) return Response.json(cached);

  let board: MarketsBoard;
  try {
    board = await buildBoard(live);
  } catch {
    board = await buildBoard(sample);
  }

  cache.set("board", board);
  return Response.json(board, {
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}
