import type { StockInfo } from "../types";

/** The NIFTY 50 index on Yahoo Finance, used as the benchmark for every forecast. */
export const BENCHMARK = { symbol: "^NSEI", name: "NIFTY 50" } as const;

/** Large, liquid NSE stocks the desk can research (Yahoo Finance symbols end in .NS). */
export const UNIVERSE: readonly StockInfo[] = [
  { symbol: "RELIANCE.NS", name: "Reliance Industries", sector: "Energy" },
  { symbol: "TCS.NS", name: "Tata Consultancy Services", sector: "IT" },
  { symbol: "INFY.NS", name: "Infosys", sector: "IT" },
  { symbol: "HDFCBANK.NS", name: "HDFC Bank", sector: "Banking" },
  { symbol: "ICICIBANK.NS", name: "ICICI Bank", sector: "Banking" },
  { symbol: "SBIN.NS", name: "State Bank of India", sector: "Banking" },
  { symbol: "BAJFINANCE.NS", name: "Bajaj Finance", sector: "Financial Services" },
  { symbol: "HINDUNILVR.NS", name: "Hindustan Unilever", sector: "FMCG" },
  { symbol: "ITC.NS", name: "ITC", sector: "FMCG" },
  { symbol: "MARUTI.NS", name: "Maruti Suzuki", sector: "Automobile" },
  { symbol: "TATAMOTORS.NS", name: "Tata Motors", sector: "Automobile" },
  { symbol: "SUNPHARMA.NS", name: "Sun Pharmaceutical", sector: "Pharma" },
  { symbol: "BHARTIARTL.NS", name: "Bharti Airtel", sector: "Telecom" },
  { symbol: "TATASTEEL.NS", name: "Tata Steel", sector: "Metals" },
  { symbol: "LT.NS", name: "Larsen & Toubro", sector: "Infrastructure" },
];

/** Finds a stock by its symbol, or undefined if it is not in the universe. */
export function findStock(symbol: string): StockInfo | undefined {
  return UNIVERSE.find((stock) => stock.symbol === symbol);
}
