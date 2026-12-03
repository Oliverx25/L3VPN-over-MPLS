import type { ReactNode } from "react";

export type DeckMode = "main" | "annex";

export type SlideDef = {
  id: string;
  section: string;
  title: string;
  mode: DeckMode;
  notes: string;
  refs?: string[];
  chapter?: boolean;
  content: ReactNode;
};
