"use client";

import { useEffect, useState } from "react";
import type { Explanation } from "@/lib/types";
import styles from "./Panels.module.css";

type Language = "english" | "hindi";
type Speech = "idle" | "speaking" | "paused";

const synth = () =>
  typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;

/** Read-aloud with pause, resume and stop. Resets whenever the text changes. */
function SpeechControls({ text, lang }: { text: string; lang: string }) {
  const [speech, setSpeech] = useState<Speech>("idle");
  useEffect(() => () => synth()?.cancel(), []);

  const read = () => {
    const engine = synth();
    if (!engine) return;
    engine.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.onend = () => setSpeech("idle");
    engine.speak(utterance);
    setSpeech("speaking");
  };

  const control = (next: Speech) => () => {
    const engine = synth();
    if (!engine) return;
    if (next === "paused") engine.pause();
    else if (next === "speaking") engine.resume();
    else engine.cancel();
    setSpeech(next);
  };

  return (
    <div className={styles.chips} role="group" aria-label="Read aloud">
      {speech === "idle" && (
        <button type="button" className={styles.chip} onClick={read}>
          🔊 Read aloud
        </button>
      )}
      {speech === "speaking" && (
        <button type="button" className={styles.chip} onClick={control("paused")}>
          ⏸ Pause
        </button>
      )}
      {speech === "paused" && (
        <button type="button" className={styles.chip} onClick={control("speaking")}>
          ▶ Resume
        </button>
      )}
      {speech !== "idle" && (
        <button type="button" className={styles.chip} onClick={control("idle")}>
          ⏹ Stop
        </button>
      )}
    </div>
  );
}

/** Plain-language explanation in English or Hindi, with a pausable read-aloud. */
export function ExplainPanel({ explanation }: { explanation: Explanation }) {
  const [language, setLanguage] = useState<Language>("english");
  const text = language === "hindi" && explanation.hindi ? explanation.hindi : explanation.english;

  return (
    <section className={styles.panel} aria-labelledby="explain-title">
      <h2 id="explain-title">In simple words</h2>
      <div className={styles.chips} role="group" aria-label="Language">
        <button
          type="button"
          className={styles.chip}
          aria-pressed={language === "english"}
          onClick={() => setLanguage("english")}
        >
          English
        </button>
        <button
          type="button"
          className={styles.chip}
          aria-pressed={language === "hindi"}
          onClick={() => setLanguage("hindi")}
          disabled={!explanation.hindi}
        >
          हिन्दी
        </button>
      </div>
      <SpeechControls key={text} text={text} lang={language === "hindi" ? "hi-IN" : "en-IN"} />
      <p lang={language === "hindi" ? "hi" : "en"} className={styles.explain}>
        {text}
      </p>
    </section>
  );
}
