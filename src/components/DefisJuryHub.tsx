import { EXHIBITS, TOTAL_FUTURE_MEMORIES } from '../data/exhibits';
import { useMuseumStore } from '../store/useMuseumStore';
import { ActiveExtensionModal } from './ExtensionPorts';

export interface DefisJuryHubProps {
  open: boolean;
  onClose: () => void;
  onOpenExtension: (ext: ActiveExtensionModal) => void;
}

export function DefisJuryHub({ open, onClose, onOpenExtension }: DefisJuryHubProps) {
  const { lang, mode, setMode, enterMuseum, restoredIds, reducedMotion } = useMuseumStore();

  if (!open) return null;

  const domNodeCount =
    typeof document !== 'undefined' ? document.querySelectorAll('*').length : 0;

  return (
    <div
      className="dialog-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="defis-jury-heading"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dialog-card" style={{ width: 'min(820px, 100%)' }}>
        <div className="dialog-header">
          <div>
            <span className="badge-pill badge-future">La Nuit de l&apos;Info 2026 · /defis</span>
            <h2 id="defis-jury-heading">
              {lang === 'fr'
                ? 'Espace Jury & Preuves Techniques (/defis)'
                : 'ركن لجنة التحكيم والإثباتات التقنية (/defis)'}
            </h2>
          </div>
          <button type="button" className="btn" onClick={onClose} aria-label="Fermer">
            ✕
          </button>
        </div>

        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.85rem' }}>
          {lang === 'fr'
            ? 'Hub conçu pour permettre aux jurys de vérifier chaque critère (Thème 2006–2046, GLSL, RGAA 4.1.2, RGESN 2024, licences 100 % libres) en moins de 60 secondes.'
            : 'مركز موحد للتحقق من جميع معايير التحكيم (الموضوع الوطني 2006–2046، مظلّل GLSL، RGAA 4.1.2، RGESN 2024، والحصانة القانونية) خلال أقل من 60 ثانية.'}
        </p>

        <div className="jury-cards-grid">
          {/* Card 1: 15-Second Script */}
          <section className="exhibit-card">
            <h3>1. Scénario de Test Jury (15 secondes)</h3>
            <ol className="facts-list" style={{ fontSize: '0.83rem', margin: '0.4rem 0' }}>
              <li>Lancez la « Visite Guidée Express 60s » (CatmullRomCurve3).</li>
              <li>Cliquez une œuvre 2046 (ITER, MOFs, mRNA) puis « Stabiliser ce souvenir » (GLSL uDissolve).</li>
              <li>Activez le son spatial (touche M) et testez la lecture vocale RGAA.</li>
              <li>Basculez en « Mode Sobre 2D » (0 KB WebGL) ou tapez <code>2046</code> pour le terminal caché.</li>
            </ol>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                onClose();
                enterMuseum({ startTour: true, enableAudio: true, force2D: false });
              }}
            >
              Lancer la Visite Guidée 60s
            </button>
          </section>

          {/* Card 2: Live RGESN 2024 & EcoIndex */}
          <section className="exhibit-card">
            <h3>2. Déclaration RGESN 2024 & EcoIndex A/B</h3>
            <ul className="facts-list" style={{ fontSize: '0.83rem', margin: '0.4rem 0' }}>
              <li>Mode actif : <strong>{mode === '2d' ? 'Mode Sobre 2D (0 KB WebGL)' : 'WebGL 2 (React.lazy)'}</strong></li>
              <li>Nœuds DOM actuels : <strong>{domNodeCount}</strong> (objectif &lt; 600 en 2D)</li>
              <li>Mémoires 2046 restaurées : <strong>{restoredIds.length} / {TOTAL_FUTURE_MEMORIES}</strong></li>
              <li><code>prefers-reduced-motion</code> : <strong>{reducedMotion ? 'Actif' : 'Standard'}</strong></li>
            </ul>
            <button
              type="button"
              className="btn btn-eco-active"
              onClick={() => {
                setMode(mode === '2d' ? '3d' : '2d');
                onClose();
              }}
            >
              {mode === '2d' ? 'Revenir en 3D' : 'Tester Mode Sobre 2D (0 KB WebGL)'}
            </button>
          </section>

          {/* Card 3: Extension Ports */}
          <section className="exhibit-card">
            <h3>3. Ports d&apos;Extension (Défis Partenaires)</h3>
            <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0.65rem' }}>
              Accès direct sans recherche pour les jurys :
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  onClose();
                  onOpenExtension('terminal');
                }}
              >
                Terminal IA (2046)
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  onClose();
                  onOpenExtension('pioneers');
                }}
              >
                Parcours Pionnières
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  onClose();
                  onOpenExtension('propose');
                }}
              >
                Proposer une Réussite
              </button>
            </div>
          </section>

          {/* Card 4: Legal Anti-Disqualification Ledger */}
          <section className="exhibit-card">
            <h3>4. Registre Légal 100 % Libre (CREDITS.md)</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0.5rem' }}>
              Zéro actif propriétaire, zéro CC-BY-NC (NIH 3DPX-023619 exclu), zéro Quaternius QAL.
            </p>
            <ul className="facts-list" style={{ fontSize: '0.78rem', maxHeight: '140px', overflowY: 'auto' }}>
              <li>HDRI & PBR : Poly Haven / ambientCG (CC0 1.0)</li>
              <li>Audio : Synthèse Web Audio API 100 % procédurale (MIT)</li>
              {EXHIBITS.map((ex) => (
                <li key={ex.id}>
                  <strong>{ex.yearLabel}</strong> — {ex.asset.license.code} ({ex.asset.license.attribution})
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
