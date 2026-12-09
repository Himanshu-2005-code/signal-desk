import type { Sector } from "../types";

export interface StressScenario {
  name: string;
  /** Price move per sector, as a fraction; sectors not listed use `others`. */
  shocks: Partial<Record<Sector, number>>;
  others: number;
}

/** Shocks every portfolio is tested against. Moves are rough, round numbers for education. */
export const STRESS_SCENARIOS: StressScenario[] = [
  { name: "Broad market falls 10%", shocks: {}, others: -0.1 },
  {
    name: "RBI raises rates by 0.50%",
    shocks: {
      Banking: -0.06,
      "Financial Services": -0.08,
      Automobile: -0.05,
      Infrastructure: -0.05,
    },
    others: -0.02,
  },
  { name: "Global IT sell-off", shocks: { IT: -0.12 }, others: -0.01 },
  {
    name: "Oil price spike",
    shocks: { Energy: 0.04, Automobile: -0.06, FMCG: -0.03, Infrastructure: -0.03 },
    others: -0.02,
  },
  { name: "Severe market crash (2008-style)", shocks: { IT: -0.15 }, others: -0.18 },
];

/** The price move a scenario applies to a given sector (falling back to `others`). */
export function shockFor(scenario: StressScenario, sector: Sector): number {
  return scenario.shocks[sector] ?? scenario.others;
}
