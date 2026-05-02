"use client";

import type { DiamondRecord } from "@/lib/types";

interface DiamondCardProps {
  diamond: DiamondRecord;
  highlighted?: boolean;
  selectionUrl: string;
  showDetails?: boolean;
}

export function DiamondCard({
  diamond,
  highlighted,
  selectionUrl,
  showDetails
}: DiamondCardProps) {
  return (
    <article className={`selector-diamond-card${highlighted ? " selected" : ""}`}>
      <div className="selector-diamond-card__body">
        <header>
          <p className="eyebrow">{diamond.shape} · {diamond.carat.toFixed(2)} ct</p>
        </header>
        <div className="selector-diamond-metrics">
          <span>Color {diamond.color}</span>
          <span>Clarity {diamond.clarity}</span>
          <span>
            {diamond.certificateUrl ? (
              <a href={diamond.certificateUrl} target="_blank" rel="noopener noreferrer" className="cert-link">
                {diamond.certificate}
              </a>
            ) : (
              diamond.certificate
            )}
          </span>
        </div>
        {showDetails ? (
          <div className="selector-diamond-card__details">
            <div className="selector-diamond-card__grade">
              <span className="selector-grade-label">Color</span>
              <div className="selector-grade-scale">
                {["D", "E", "F", "G", "H", "I", "J"].map((grade) => (
                  <span key={grade} className={`selector-grade-item${diamond.color === grade ? " active" : ""}`}>
                    {grade}
                  </span>
                ))}
              </div>
            </div>
            <div className="selector-diamond-card__grade">
              <span className="selector-grade-label">Clarity</span>
              <div className="selector-grade-scale">
                {["FL", "IF", "VVS1", "VVS2", "VS1", "VS2", "SI1", "SI2"].map((grade) => (
                  <span key={grade} className={`selector-grade-item${diamond.clarity === grade ? " active" : ""}`}>
                    {grade}
                  </span>
                ))}
              </div>
            </div>
            <div className="selector-detail-stat">
              <span>Cut Precision</span>
              <strong>Very Good</strong>
            </div>
            <div className="selector-detail-stat">
              <span>Measurements</span>
              <strong>{diamond.measurements}</strong>
            </div>
            <div className="selector-detail-stat">
              <span>Polish</span>
              <strong>Very Good</strong>
            </div>
            <div className="selector-detail-stat">
              <span>Symmetry</span>
              <strong>Very Good</strong>
            </div>
            {diamond.certificateUrl ? (
              <div className="selector-detail-stat">
                <span>Certificate</span>
                <a href={diamond.certificateUrl} target="_blank" rel="noopener noreferrer" className="cert-link">
                  {diamond.certificate} Certificate ↗
                </a>
              </div>
            ) : null}
          </div>
        ) : null}
        <p className="selector-diamond-price">${diamond.price.toLocaleString("en-US")}</p>
        <a className="button-primary selector-diamond-button" href={selectionUrl}>
          Select this diamond
        </a>
      </div>
      <div className="selector-table-thumb selector-diamond-card__thumb" aria-hidden="true">
        {(diamond as any).imageUrl && (
          <img
            src={(diamond as any).imageUrl}
            alt={diamond.title}
            style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "4px" }}
          />
        )}
      </div>
    </article>
  );
}
