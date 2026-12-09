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
  { symbol: "WIPRO.NS", name: "Wipro", sector: "IT" },
  { symbol: "HCLTECH.NS", name: "HCL Technologies", sector: "IT" },
  { symbol: "TECHM.NS", name: "Tech Mahindra", sector: "IT" },
  { symbol: "AXISBANK.NS", name: "Axis Bank", sector: "Banking" },
  { symbol: "KOTAKBANK.NS", name: "Kotak Mahindra Bank", sector: "Banking" },
  { symbol: "BAJAJFINSV.NS", name: "Bajaj Finserv", sector: "Financial Services" },
  { symbol: "NESTLEIND.NS", name: "Nestlé India", sector: "FMCG" },
  { symbol: "BRITANNIA.NS", name: "Britannia Industries", sector: "FMCG" },
  { symbol: "TATACONSUM.NS", name: "Tata Consumer Products", sector: "FMCG" },
  { symbol: "M&M.NS", name: "Mahindra & Mahindra", sector: "Automobile" },
  { symbol: "BAJAJ-AUTO.NS", name: "Bajaj Auto", sector: "Automobile" },
  { symbol: "EICHERMOT.NS", name: "Eicher Motors", sector: "Automobile" },
  { symbol: "DRREDDY.NS", name: "Dr. Reddy's Laboratories", sector: "Pharma" },
  { symbol: "CIPLA.NS", name: "Cipla", sector: "Pharma" },
  { symbol: "IDEA.NS", name: "Vodafone Idea", sector: "Telecom" },
  { symbol: "JSWSTEEL.NS", name: "JSW Steel", sector: "Metals" },
  { symbol: "HINDALCO.NS", name: "Hindalco Industries", sector: "Metals" },
  { symbol: "VEDL.NS", name: "Vedanta", sector: "Metals" },
  { symbol: "NTPC.NS", name: "NTPC", sector: "Energy" },
  { symbol: "ONGC.NS", name: "Oil and Natural Gas Corporation", sector: "Energy" },
  { symbol: "COALINDIA.NS", name: "Coal India", sector: "Energy" },
  { symbol: "POWERGRID.NS", name: "Power Grid Corporation", sector: "Infrastructure" },
  { symbol: "ADANIPORTS.NS", name: "Adani Ports and SEZ", sector: "Infrastructure" },
];

/** Finds a stock by its symbol, or undefined if it is not in the universe. */
export function findStock(symbol: string): StockInfo | undefined {
  return UNIVERSE.find((stock) => stock.symbol === symbol);
}
