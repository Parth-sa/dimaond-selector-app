export default function Loading() {
  return (
    <div className="selector-shell selector-shell--premium selector-shell--loading" aria-busy="true" aria-live="polite">
      <aside className="selector-sidebar">
        <div className="selector-sidebar__panel selector-skeleton-panel">
          <div className="selector-skeleton selector-skeleton--eyebrow" />
          <div className="selector-skeleton selector-skeleton--title" />
          <div className="selector-skeleton selector-skeleton--copy" />

          <div className="selector-skeleton selector-skeleton--toggle" />
          <div className="selector-skeleton selector-skeleton--toggle" />

          <div className="selector-skeleton selector-skeleton--button" />

          {Array.from({ length: 3 }).map((_, index) => (
            <div key={`filter-group-${index}`} className="selector-skeleton-group">
              <div className="selector-skeleton-row">
                <div className="selector-skeleton selector-skeleton--slider-label" />
                <div className="selector-skeleton selector-skeleton--tiny" />
              </div>
              <div className="selector-skeleton-chips">
                {Array.from({ length: index === 0 ? 6 : index === 1 ? 2 : 4 }).map((__, chipIndex) => (
                  <div
                    key={`filter-group-${index}-chip-${chipIndex}`}
                    className="selector-skeleton selector-skeleton--chip"
                  />
                ))}
              </div>
            </div>
          ))}

          <div className="selector-skeleton selector-skeleton--slider-label" />
          <div className="selector-skeleton selector-skeleton--slider" />
          <div className="selector-skeleton selector-skeleton--input-row" />

          <div className="selector-skeleton selector-skeleton--slider-label" />
          <div className="selector-skeleton selector-skeleton--slider" />
          <div className="selector-skeleton selector-skeleton--scale" />

          <div className="selector-skeleton selector-skeleton--slider-label" />
          <div className="selector-skeleton selector-skeleton--slider" />
          <div className="selector-skeleton selector-skeleton--scale" />

          <div className="selector-skeleton selector-skeleton--button" />
          <div className="selector-skeleton selector-skeleton--button" />
          <div className="selector-skeleton selector-skeleton--button" />
        </div>
      </aside>

      <main className="selector-content">
        <section className="selector-active-filters selector-skeleton-panel">
          <div className="selector-skeleton-row">
            <div className="selector-skeleton selector-skeleton--eyebrow" />
            <div className="selector-skeleton selector-skeleton--tiny" />
          </div>
          <div className="selector-skeleton-chips">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={`active-chip-${index}`} className="selector-skeleton selector-skeleton--chip" />
            ))}
          </div>
        </section>

        <section className="selector-selection-bar selector-skeleton-panel">
          <div className="selector-selection-bar__left selector-skeleton-selection">
            <div className="selector-skeleton selector-skeleton--ring" />
            <div className="selector-skeleton-copy">
              <div className="selector-skeleton selector-skeleton--eyebrow" />
              <div className="selector-skeleton selector-skeleton--title selector-skeleton--short" />
              <div className="selector-skeleton selector-skeleton--copy selector-skeleton--wide" />
              <div className="selector-skeleton selector-skeleton--copy selector-skeleton--narrow" />
            </div>
          </div>
          <div className="selector-selection-bar__actions selector-skeleton-actions">
            <div className="selector-skeleton selector-skeleton--button" />
            <div className="selector-skeleton selector-skeleton--hero-art" />
          </div>
        </section>

        <section className="selector-table-shell selector-skeleton-panel">
          <div className="selector-table-shell__header selector-skeleton-table-header">
            <div className="selector-skeleton-copy">
              <div className="selector-skeleton selector-skeleton--eyebrow" />
              <div className="selector-skeleton selector-skeleton--title" />
              <div className="selector-skeleton selector-skeleton--copy selector-skeleton--wide" />
            </div>
            <div className="selector-skeleton selector-skeleton--button selector-skeleton--sort" />
          </div>

          <div className="selector-skeleton-table">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={`row-${index}`} className="selector-skeleton-table__row">
                <div className="selector-skeleton selector-skeleton--cell selector-skeleton--diamond-card">
                  <div className="selector-skeleton selector-skeleton--thumb" />
                  <div className="selector-skeleton-card-copy">
                    <div className="selector-skeleton selector-skeleton--text selector-skeleton--wide" />
                    <div className="selector-skeleton selector-skeleton--text selector-skeleton--narrow" />
                  </div>
                </div>
                <div className="selector-skeleton selector-skeleton--cell selector-skeleton--text" />
                <div className="selector-skeleton selector-skeleton--cell selector-skeleton--text" />
                <div className="selector-skeleton selector-skeleton--cell selector-skeleton--text" />
                <div className="selector-skeleton selector-skeleton--cell selector-skeleton--text" />
                <div className="selector-skeleton selector-skeleton--cell selector-skeleton--text" />
                <div className="selector-skeleton selector-skeleton--cell selector-skeleton--price" />
                <div className="selector-skeleton selector-skeleton--cell selector-skeleton--button" />
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
