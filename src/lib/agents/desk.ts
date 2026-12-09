/**
 * The orchestrator. ResearchDesk runs the agents in order, verifies every citation,
 * and substitutes cited rule-based agents for any AI step that cannot finish.
 */
import { AI_BUDGET_MS } from "../config";
import { mergeReports, verifyClaims } from "../citations";
import type { MarketPack } from "../data/market";
import { screenDocuments } from "../guard/screen";
import { applyGuardrails, calibrate } from "../guardrails";
import type {
  Analysis,
  Argument,
  Claim,
  CitationReport,
  DeskEvent,
  Explanation,
  SourceDoc,
  Stance,
  StockInfo,
  Thesis,
} from "../types";
import type { LanguageModel } from "./llm";
import * as prompts from "./prompts";
import { ruleDebate, ruleExplanation, ruleFindings, ruleThesis, forecastOf } from "./rules";
import { argumentSchema, explainSchema, judgeSchema, researchSchema } from "./schemas";

const STEP_TIMEOUT_MS = 10_000;
/** After this many failed model calls the desk stops asking the AI and finishes with rules. */
const MAX_AI_FAILURES = 2;
const MIN_TIME_FOR_A_CALL_MS = 3_000;
const STANCES: Stance[] = ["bull", "bear", "skeptic"];
const STANCE_AGENT = { bull: "Bull", bear: "Bear", skeptic: "Skeptic" } as const;

type Emit = (event: DeskEvent) => void;

/**
 * The research desk. Data passes the manipulation guard first; then the Researcher, three
 * debaters, the Judge and the Explainer each run on Gemini, with every citation checked in code.
 * Any step the AI cannot finish is done by rules instead, so a full, cited answer always comes back.
 */
export class ResearchDesk {
  private readonly deadline = Date.now() + AI_BUDGET_MS;
  private aiFailures = 0;
  private readonly reports: CitationReport[] = [];

  constructor(
    private readonly model: LanguageModel | null,
    private readonly emit: Emit = () => {},
    private readonly signal?: AbortSignal,
  ) {}

  async analyse(stock: StockInfo, pack: MarketPack): Promise<Analysis> {
    const { accepted, quarantined } = this.guard(pack.docs);
    const findings = await this.research(stock, accepted);
    const debate = await this.debate(stock, findings, accepted, pack);
    const thesis = await this.judge(stock, debate, accepted, pack);
    const explanation = await this.explain(stock, thesis);
    const citationReport = this.audit();
    return {
      stock,
      thesis,
      debate,
      explanation,
      citationReport,
      accepted,
      quarantined,
      volatility: pack.metrics.volatility,
      source: this.model && this.aiFailures === 0 ? "ai" : "rules",
      dataMode: pack.mode,
      generatedAt: new Date().toISOString(),
    };
  }

  private guard(docs: SourceDoc[]) {
    const result = screenDocuments(docs);
    const blocked = result.quarantined
      .map((item) => `${item.doc.id} (${item.reasons[0]})`)
      .join("; ");
    this.emit({
      agent: "Guard",
      status: result.quarantined.length ? "warning" : "done",
      message: result.quarantined.length
        ? `Accepted ${result.accepted.length} sources and quarantined ${result.quarantined.length}: ${blocked}`
        : `All ${result.accepted.length} sources passed the manipulation checks.`,
    });
    return result;
  }

  /** Runs one model call, or returns undefined so the caller uses rules instead. */
  private async ask<T>(
    label: string,
    call: (model: LanguageModel, timeoutMs: number) => Promise<T>,
  ): Promise<T | undefined> {
    const remaining = this.deadline - Date.now();
    if (
      !this.model ||
      this.aiFailures >= MAX_AI_FAILURES ||
      remaining < MIN_TIME_FOR_A_CALL_MS ||
      this.signal?.aborted
    )
      return undefined;
    try {
      return await call(this.model, Math.min(STEP_TIMEOUT_MS, remaining));
    } catch (error) {
      this.aiFailures += 1;
      console.warn(`${label} failed, using rules:`, String(error).slice(0, 160));
      this.emit({
        agent: "Auditor",
        status: "warning",
        message: `The AI could not finish the ${label} step, so cited rules took over.`,
      });
      return undefined;
    }
  }

  /** Keeps only claims whose citations are real, and records the result for the audit. */
  private checked(claims: Claim[], accepted: SourceDoc[]): Claim[] {
    const { claims: kept, report } = verifyClaims(claims, accepted);
    this.reports.push(report);
    return kept;
  }

  private async research(stock: StockInfo, accepted: SourceDoc[]): Promise<Claim[]> {
    this.emit({
      agent: "Researcher",
      status: "working",
      message: `Reading ${accepted.length} sources…`,
    });
    const output = await this.ask("research", (model, timeoutMs) =>
      model.generateJson({
        system: prompts.RESEARCHER_SYSTEM,
        prompt: prompts.researcherPrompt(stock, accepted),
        schema: researchSchema,
        timeoutMs,
        signal: this.signal,
      }),
    );
    const verified = output ? this.checked(output.findings, accepted) : [];
    const findings =
      verified.length > 0 ? verified : this.checked(ruleFindings(accepted), accepted);
    this.emit({
      agent: "Researcher",
      status: "done",
      message: `Extracted ${findings.length} cited findings.`,
    });
    return findings;
  }

  private async debate(
    stock: StockInfo,
    findings: Claim[],
    accepted: SourceDoc[],
    pack: MarketPack,
  ): Promise<Argument[]> {
    for (const stance of STANCES)
      this.emit({ agent: STANCE_AGENT[stance], status: "working", message: "Building a case…" });
    const fallback = ruleDebate(accepted, pack.metrics, pack.benchmarkReturn);
    const sides = await Promise.all(
      STANCES.map(async (stance, index): Promise<Argument> => {
        const output = await this.ask(`${stance} debate`, (model, timeoutMs) =>
          model.generateJson({
            system: prompts.debaterSystem(stance),
            prompt: prompts.debaterPrompt(stock, findings, accepted),
            schema: argumentSchema,
            timeoutMs,
            signal: this.signal,
          }),
        );
        const claims = output ? this.checked(output.claims, accepted) : [];
        const side =
          output && claims.length > 0
            ? { stance, summary: applyGuardrails(output.summary), claims }
            : (fallback[index] as Argument);
        this.emit({ agent: STANCE_AGENT[stance], status: "done", message: side.summary });
        return side;
      }),
    );
    return sides;
  }

  private async judge(
    stock: StockInfo,
    debate: Argument[],
    accepted: SourceDoc[],
    pack: MarketPack,
  ): Promise<Thesis> {
    this.emit({ agent: "Judge", status: "working", message: "Weighing the debate…" });
    const output = await this.ask("judge", (model, timeoutMs) =>
      model.generateJson({
        system: prompts.JUDGE_SYSTEM,
        prompt: prompts.judgePrompt(stock, debate, accepted),
        schema: judgeSchema,
        timeoutMs,
        signal: this.signal,
      }),
    );
    const claims = output ? this.checked(output.claims, accepted) : [];
    const thesis =
      output && claims.length > 0
        ? this.toThesis(output, claims)
        : ruleThesis(stock, pack.metrics, pack.benchmarkReturn, accepted);
    this.emit({
      agent: "Judge",
      status: "done",
      message: `Forecast: ${thesis.forecast.statement}.`,
    });
    return thesis;
  }

  private toThesis(
    output: {
      direction: "outperform" | "underperform";
      probability: number;
      summary: string;
      risks: string[];
    },
    claims: Claim[],
  ): Thesis {
    const flipped = output.probability < 0.5;
    const direction = flipped
      ? output.direction === "outperform"
        ? "underperform"
        : "outperform"
      : output.direction;
    const probability = calibrate(flipped ? 1 - output.probability : output.probability);
    return {
      forecast: forecastOf(direction, probability),
      summary: applyGuardrails(output.summary),
      claims,
      risks: output.risks.map(applyGuardrails),
    };
  }

  private async explain(stock: StockInfo, thesis: Thesis): Promise<Explanation> {
    this.emit({
      agent: "Explainer",
      status: "working",
      message: "Writing it in plain English and Hindi…",
    });
    const output = await this.ask("explain", (model, timeoutMs) =>
      model.generateJson({
        system: prompts.EXPLAINER_SYSTEM,
        prompt: prompts.explainerPrompt(
          stock,
          thesis.forecast.statement,
          thesis.summary,
          thesis.risks,
        ),
        schema: explainSchema,
        timeoutMs,
        signal: this.signal,
      }),
    );
    const explanation = output
      ? { english: applyGuardrails(output.english), hindi: applyGuardrails(output.hindi) }
      : ruleExplanation(stock, thesis);
    this.emit({ agent: "Explainer", status: "done", message: "Explanation ready." });
    return explanation;
  }

  private audit(): CitationReport {
    const report = mergeReports(this.reports);
    const percent = Math.round(report.accuracy * 100);
    this.emit({
      agent: "Auditor",
      status: report.dropped.length ? "warning" : "done",
      message: `Checked ${report.checked} citations: ${percent}% matched their source word for word. ${report.dropped.length} unsupported claim(s) removed.`,
    });
    return report;
  }
}
