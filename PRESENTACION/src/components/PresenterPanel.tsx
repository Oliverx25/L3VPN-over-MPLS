import { useEffect, useState } from "react";
import type { SlideDef } from "../content/types";

type Props = {
  current: SlideDef;
  nextSlide: SlideDef | null;
  index: number;
  total: number;
  onClose: () => void;
};

export function PresenterPanel({ current, nextSlide, index, total, onClose }: Props) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <aside className="presenter-panel" aria-label="Notas del presentador">
      <header>
        <h2>
          Presentador · {String(index + 1).padStart(2, "0")}/{String(total).padStart(2, "0")}
        </h2>
        <button type="button" onClick={onClose}>
          Cerrar
        </button>
      </header>

      <p className="presenter-timer">{mm}:{ss}</p>

      <div>
        <strong style={{ display: "block", marginBottom: 8 }}>{current.title}</strong>
        <p className="notes-body">{current.notes}</p>
      </div>

      <div className="next-preview">
        <strong>Siguiente</strong>
        {nextSlide ? (
          <p className="notes-body">
            {nextSlide.section} · {nextSlide.title}
          </p>
        ) : (
          <p className="notes-body">Fin del modo actual</p>
        )}
      </div>
    </aside>
  );
}
