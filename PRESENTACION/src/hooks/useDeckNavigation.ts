import { useCallback, useEffect, useMemo, useState } from "react";
import type { DeckMode, SlideDef } from "../content/types";

function clamp(value: number, max: number) {
  return Math.max(0, Math.min(value, max));
}

function isInteractiveTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest(
      "button, input, textarea, select, [contenteditable='true'], [data-step-player], [data-deck-interactive]",
    ),
  );
}

export function useDeckNavigation(main: SlideDef[], annex: SlideDef[]) {
  const [mode, setMode] = useState<DeckMode>("main");
  const [index, setIndex] = useState(0);
  const [notesOpen, setNotesOpen] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [chromeVisible, setChromeVisible] = useState(false);

  const deck = mode === "main" ? main : annex;
  const total = deck.length;
  const current = deck[clamp(index, Math.max(total - 1, 0))];
  const nextSlide = deck[clamp(index + 1, Math.max(total - 1, 0))];

  const sections = useMemo(() => {
    const map = new Map<string, number>();
    deck.forEach((slide, i) => {
      if (!map.has(slide.section)) map.set(slide.section, i);
    });
    return [...map.entries()].map(([section, start]) => ({ section, start }));
  }, [deck]);

  const goTo = useCallback(
    (next: number) => {
      setIndex(clamp(next, Math.max(total - 1, 0)));
      setTocOpen(false);
    },
    [total],
  );

  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  const switchMode = useCallback((nextMode: DeckMode) => {
    setMode(nextMode);
    setIndex(0);
    setTocOpen(false);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const modeParam = params.get("mode");
    const slideParam = Number(params.get("slide"));
    if (modeParam === "annex") setMode("annex");
    if (modeParam === "main") setMode("main");
    if (Number.isFinite(slideParam) && slideParam >= 1) {
      setIndex(slideParam - 1);
    }
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("mode", mode);
    url.searchParams.set("slide", String(index + 1));
    window.history.replaceState({}, "", url);
  }, [mode, index]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isInteractiveTarget(event.target)) {
        if (event.key === "Escape") {
          setTocOpen(false);
        }
        return;
      }

      if (["ArrowRight", "PageDown", " ", "Enter"].includes(event.key)) {
        event.preventDefault();
        next();
      }
      if (["ArrowLeft", "PageUp", "Backspace"].includes(event.key)) {
        event.preventDefault();
        prev();
      }
      if (event.key === "Home") {
        event.preventDefault();
        goTo(0);
      }
      if (event.key === "End") {
        event.preventDefault();
        goTo(total - 1);
      }
      if (event.key.toLowerCase() === "n") {
        setNotesOpen((value) => !value);
      }
      if (event.key.toLowerCase() === "i") {
        setTocOpen((value) => !value);
      }
      if (event.key.toLowerCase() === "a") {
        switchMode(mode === "main" ? "annex" : "main");
      }
      if (event.key.toLowerCase() === "h") {
        setChromeVisible((value) => !value);
      }
      if (event.key.toLowerCase() === "f") {
        if (!document.fullscreenElement) {
          void document.documentElement.requestFullscreen();
        } else {
          void document.exitFullscreen();
        }
      }
      if (event.key === "Escape") {
        setTocOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goTo, mode, next, prev, switchMode, total]);

  useEffect(() => {
    setIndex((value) => clamp(value, Math.max(total - 1, 0)));
  }, [total]);

  return {
    mode,
    index,
    total,
    current,
    nextSlide: index < total - 1 ? nextSlide : null,
    sections,
    notesOpen,
    tocOpen,
    chromeVisible,
    setChromeVisible,
    setNotesOpen,
    setTocOpen,
    goTo,
    next,
    prev,
    switchMode,
    progress: total ? ((index + 1) / total) * 100 : 0,
  };
}
