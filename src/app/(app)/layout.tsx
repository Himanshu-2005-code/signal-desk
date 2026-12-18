import { MarketRail } from "@/components/shell/MarketRail";
import { Sidebar } from "@/components/shell/Sidebar";
import shell from "@/components/shell/shell.module.css";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={shell.shell}>
      <Sidebar />
      <div className={shell.content}>
        <MarketRail />
        <main className={shell.contentInner} id="main">
          {children}
        </main>
      </div>
    </div>
  );
}
