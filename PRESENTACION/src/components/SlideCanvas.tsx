import { useEffect, useRef, useState, type ReactNode } from "react";

const CANVAS_W = 1920;
const CANVAS_H = 1080;

type SlideCanvasProps = {
  children: ReactNode;
  dark?: boolean;
  className?: string;
};

/**
 * Escala proporcional del lienzo 1920×1080 respecto al viewport,
 * evitando vw/vh independientes por componente.
 */
export function SlideCanvas({ children, dark = false, className = "" }: SlideCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const update = () => {
      const { width, height } = host.getBoundingClientRect();
      const next = Math.min(width / CANVAS_W, height / CANVAS_H);
      setScale(next > 0 ? next : 1);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={hostRef} className={`slide-canvas-host${dark ? " is-dark" : ""}`}>
      <div
        className={`slide-canvas${className ? ` ${className}` : ""}`}
        style={{
          width: CANVAS_W,
          height: CANVAS_H,
          transform: `scale(${scale})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
