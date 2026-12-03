import { annexSlides, mainSlides } from "../content/slides";
import { useDeckNavigation } from "../hooks/useDeckNavigation";
import { PresenterPanel } from "./PresenterPanel";
import { SlideCanvas } from "./SlideCanvas";

export function Deck() {
  const nav = useDeckNavigation(mainSlides, annexSlides);
  const dark = Boolean(nav.current?.chapter);

  if (!nav.current) {
    return null;
  }

  return (
    <div
      className={`deck${nav.chromeVisible ? " show-chrome" : ""}${dark ? " is-dark-slide" : ""}`}
      data-deck-total={nav.total}
      data-deck-index={nav.index + 1}
      data-deck-mode={nav.mode}
      onMouseMove={(event) => {
        if (nav.chromeVisible) return;
        const y = event.clientY;
        const nearEdge = y < 40 || y > window.innerHeight - 40;
        event.currentTarget.classList.toggle("show-chrome-hover", nearEdge);
      }}
      onMouseLeave={(event) => {
        event.currentTarget.classList.remove("show-chrome-hover");
      }}
    >
      <div className="deck-hotzone top" aria-hidden />
      <div className="deck-hotzone bottom" aria-hidden />

      <header className="deck-chrome">
        <div className="deck-brand">
          <strong>MPLS · L3VPN</strong>
          <small>{nav.current.section}</small>
        </div>
        <div className="deck-progress" aria-hidden>
          <div style={{ width: `${nav.progress}%` }} />
        </div>
        <div className="deck-actions">
          <button type="button" onClick={() => nav.setTocOpen(true)} title="Índice (I)">
            Índice
          </button>
          <button
            type="button"
            onClick={() => nav.switchMode(nav.mode === "main" ? "annex" : "main")}
            title="Anexo (A)"
          >
            {nav.mode === "main" ? "Anexo" : "Principal"}
          </button>
          <button type="button" onClick={() => nav.setNotesOpen((value) => !value)} title="Notas (N)">
            Notas
          </button>
          <button type="button" onClick={() => nav.setChromeVisible((value) => !value)} title="Chrome (H)">
            UI
          </button>
          <span className="deck-count">
            {String(nav.index + 1).padStart(2, "0")}/{String(nav.total).padStart(2, "0")}
          </span>
        </div>
      </header>

      <main className="deck-stage" aria-live="polite">
        <SlideCanvas dark={dark} key={`${nav.mode}-${nav.current.id}`}>
          {nav.current.content}
        </SlideCanvas>
      </main>

      <div className="slide-indicator" aria-hidden>
        {nav.mode === "annex" ? "A" : "M"}
        {String(nav.index + 1).padStart(2, "0")}
      </div>

      <footer className="deck-chrome is-bottom">
        <p className="deck-hint">← → · Espacio · F · H chrome · I índice · N notas · A anexo</p>
        <div className="deck-nav">
          <button type="button" onClick={nav.prev} disabled={nav.index === 0}>
            Anterior
          </button>
          <button
            type="button"
            className="primary"
            onClick={nav.next}
            disabled={nav.index === nav.total - 1}
          >
            Siguiente
          </button>
        </div>
      </footer>

      {nav.notesOpen ? (
        <PresenterPanel
          current={nav.current}
          nextSlide={nav.nextSlide}
          index={nav.index}
          total={nav.total}
          onClose={() => nav.setNotesOpen(false)}
        />
      ) : null}

      {nav.tocOpen ? (
        <div className="toc-overlay" role="dialog" aria-modal="true" aria-label="Índice">
          <div className="toc-panel">
            <header>
              <strong>Índice · {nav.mode === "main" ? "Presentación" : "Anexo"}</strong>
              <button type="button" onClick={() => nav.setTocOpen(false)}>
                Cerrar
              </button>
            </header>
            <div className="toc-sections">
              {nav.sections.map((section) => (
                <button key={section.section} type="button" onClick={() => nav.goTo(section.start)}>
                  {section.section}
                </button>
              ))}
            </div>
            <ol>
              {(nav.mode === "main" ? mainSlides : annexSlides).map((slide, i) => (
                <li key={slide.id}>
                  <button type="button" onClick={() => nav.goTo(i)}>
                    <span>{String(i + 1).padStart(2, "0")}</span>
                    {slide.title}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : null}
    </div>
  );
}
