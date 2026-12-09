import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SignalDesk: AI research desk for Indian stocks",
  description:
    "Multi-agent research on NSE stocks: cited findings, a Bull vs Bear vs Skeptic debate, calibrated forecasts, manipulation resistance and a risk-managed paper portfolio.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
