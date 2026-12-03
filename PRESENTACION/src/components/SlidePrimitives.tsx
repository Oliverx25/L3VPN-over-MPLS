import type { ReactNode } from "react";

export function Kicker({ children }: { children: ReactNode }) {
  return <p className="kicker">{children}</p>;
}

export function Title({ children }: { children: ReactNode }) {
  return <h1 className="slide-title">{children}</h1>;
}

export function Lead({ children }: { children: ReactNode }) {
  return <p className="lead">{children}</p>;
}

export function Body({ children }: { children: ReactNode }) {
  return <p className="body">{children}</p>;
}

export function Ref({ children }: { children: ReactNode }) {
  return <p className="ref-line">{children}</p>;
}

export function ChapterMark({ index, label }: { index: string; label: string }) {
  return (
    <p className="chapter-mark">
      <span>{index}</span>
      <span aria-hidden>·</span>
      <span>{label}</span>
    </p>
  );
}

export function SlideShell({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`slide-shell${className ? ` ${className}` : ""}`}>{children}</div>;
}
