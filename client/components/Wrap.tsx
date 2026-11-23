import type { ReactNode } from "react";

/** The site's content column: 1180px wide, 16px gutters on a phone. */
export default function Wrap({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1180px] px-4 ${className}`}>{children}</div>;
}

export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`text-[11px] font-bold uppercase tracking-[.22em] text-muted-foreground ${className}`}>{children}</p>;
}
