"use client";

import { useState } from "react";
import type { Explanation } from "@/lib/types";
import styles from "./Panels.module.css";

type Language = "english" | "hindi";

/** Plain-language explanation in English or Hindi, with an optional read-aloud. */
export function ExplainPanel({ explanation }: { explanation: Explanation }) {
  const [language, setLanguage] = useState<Language>("english");
  const text = language === "hindi" && explanation.hindi ? explanation.hindi : explanation.english;

  const speak = () => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === "hindi" ? "hi-IN" : "en-IN";
    window.speechSynthesis.speak(utterance);
  };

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
        <button type="button" className={styles.chip} onClick={speak}>
          🔊 Read aloud
        </button>
      </div>
      <p lang={language === "hindi" ? "hi" : "en"} className={styles.explain}>
        {text}
      </p>
    </section>
  );
}
