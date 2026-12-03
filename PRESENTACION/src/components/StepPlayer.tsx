import { useEffect, useRef, useState, type ReactNode } from "react";

export type Step = {
  title: string;
  detail: string;
  visual?: ReactNode;
};

type Props = {
  steps: Step[];
  caption?: string;
  intervalMs?: number;
};

/**
 * Controles locales del slide. No registra listeners globales:
 * el deck ignora flechas/espacio cuando el foco está dentro de [data-step-player].
 */
export function StepPlayer({ steps, caption, intervalMs = 2000 }: Props) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const indexRef = useRef(0);
  const current = steps[index];

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      const next = indexRef.current + 1;
      if (next >= steps.length) {
        setPlaying(false);
        return;
      }
      setIndex(next);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [playing, steps.length, intervalMs]);

  return (
    <div className="step-player" data-step-player>
      <div className="step-visual">{current.visual ?? <div className="step-fallback">{current.title}</div>}</div>
      <div className="step-meta">
        <div className="step-progress" aria-hidden>
          {steps.map((step, i) => (
            <button
              key={`${step.title}-${i}`}
              type="button"
              className={i === index ? "is-current" : i < index ? "is-done" : ""}
              onClick={() => {
                setPlaying(false);
                setIndex(i);
              }}
              aria-label={`Paso ${i + 1}: ${step.title}`}
            />
          ))}
        </div>
        <div className="step-copy">
          <strong>
            Paso {index + 1}/{steps.length}: {current.title}
          </strong>
          <p>{current.detail}</p>
          {caption ? <span className="step-caption">{caption}</span> : null}
        </div>
        <div className="step-controls">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setIndex(0);
            }}
          >
            Reiniciar
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setIndex((value) => Math.max(0, value - 1));
            }}
            disabled={index === 0}
          >
            Anterior
          </button>
          <button type="button" className="primary" onClick={() => setPlaying((value) => !value)}>
            {playing ? "Pausar" : "Reproducir"}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setIndex((value) => Math.min(steps.length - 1, value + 1));
            }}
            disabled={index === steps.length - 1}
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>
  );
}
