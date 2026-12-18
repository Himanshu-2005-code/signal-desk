"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import shell from "./shell.module.css";

const NAV = [
  {
    href: "/desk",
    label: "Research desk",
    sub: "Run the five agents",
    icon: "M4 5h16M4 12h16M4 19h10",
  },
  {
    href: "/markets",
    label: "Live markets",
    sub: "NSE board & movers",
    icon: "M4 19V5m0 14h16M8 15l3-4 3 2 4-6",
  },
  {
    href: "/portfolio",
    label: "Paper portfolio",
    sub: "Risk-managed book",
    icon: "M4 7h16v12H4zM8 7V5h8v2",
  },
] as const;

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className={shell.sidebar}>
      <Link href="/" className={shell.wordmark}>
        Signal<b>Desk</b>
        <small>NSE equity research</small>
      </Link>
      <nav className={shell.nav} aria-label="Workspace">
        {NAV.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={shell.navItem}
              aria-current={active ? "page" : undefined}
            >
              <svg
                className={shell.ico}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d={item.icon} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>
                {item.label}
                <span className={shell.sub}>{item.sub}</span>
              </span>
            </Link>
          );
        })}
      </nav>
      <div className={shell.sidebarFoot}>
        <b>Paper trades only.</b> Educational research, not investment advice. Built by Himanshu.
      </div>
    </aside>
  );
}
