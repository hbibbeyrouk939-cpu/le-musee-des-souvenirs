import { spatialAudio } from '../audio/SpatialAudioEngine';
import { EXHIBITS, TOTAL_FUTURE_MEMORIES } from '../data/exhibits';
import { useMuseumStore } from '../store/useMuseumStore';

const COPY = {
  fr: {
    stabilize: 'Stabiliser ce souvenir',
    stabilized: 'Mémoire fixée ✓',
    close: 'Fermer la fiche',
    facts: 'Faits & Chiffres Vérifiés',
    nuance: 'Rigueur scientifique',
    license: 'Licence',
    fadingState: 'Effacement (38 %)',
    fixedState: 'Mémoire fixée (100 %)',
    archiveState: 'Archive 2006–2026',
    counterPrefix: 'Mémoire 2046',
    listen: 'Écouter la fiche (Web Speech)',
  },
  ar: {
    stabilize: 'تثبيت هذه الذكرى',
    stabilized: 'ذكرى مثبّتة ✓',
    close: 'إغلاق البطاقة',
    facts: 'حقائق وأرقام موثّقة',
    nuance: 'الضبط العلمي',
    license: 'الترخيص',
    fadingState: 'ذاكرة متلاشية (38%)',
    fixedState: 'ذكرى مثبّتة (100%)',
    archiveState: 'أرشيف 2006–2026',
    counterPrefix: 'ذاكرة 2046',
    listen: 'استمع للبطاقة (قراءة صوتية)',
  },
} as const;

export function ExhibitDrawer() {
  const { lang, activeExhibitId, setActiveExhibit, restoredIds, restoreMemory } = useMuseumStore();

  if (!activeExhibitId) return null;
  const exhibit = EXHIBITS.find((e) => e.id === activeExhibitId);
  if (!exhibit) return null;

  const t = COPY[lang];
  const isFuture = exhibit.era === 'future';
  const isRestored = restoredIds.includes(exhibit.id);
  const stabilityPct = !isFuture || isRestored ? 100 : 38;

  return (
    <aside className="hud-exhibit-card" aria-label={exhibit.title[lang]} role="region">
      <div className="dialog-header">
        <div>
          <div className="card-badges">
            <span className={`badge-pill ${isFuture ? 'badge-future' : 'badge-past'}`}>
              {exhibit.yearLabel}
            </span>
            <span className={`badge-pill ${isFuture ? 'badge-future' : ''}`}>
              {isFuture ? (isRestored ? t.fixedState : t.fadingState) : t.archiveState}
            </span>
          </div>
          <h2 style={{ fontSize: '1.35rem', marginTop: '0.45rem' }}>{exhibit.title[lang]}</h2>
        </div>

        <button
          type="button"
          className="btn"
          onClick={() => setActiveExhibit(null)}
          aria-label={t.close}
        >
          ✕
        </button>
      </div>

      <p className="exhibit-metric" style={{ marginTop: '0.65rem' }}>
        {exhibit.keyMetric[lang]}
      </p>

      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0.65rem 0' }}>
        {exhibit.summary[lang]}
      </p>

      {isFuture && (
        <div
          style={{
            margin: '0.75rem 0',
            padding: '0.65rem 0.8rem',
            borderRadius: '0.75rem',
            background: 'rgba(103, 232, 237, 0.08)',
            border: '1px solid rgba(103, 232, 237, 0.28)',
          }}
        >
          <div className="memory-meter-row" style={{ fontSize: '0.8rem', marginBottom: '0.35rem' }}>
            <span>
              {t.counterPrefix} : {restoredIds.length} / {TOTAL_FUTURE_MEMORIES}
            </span>
            <strong>{stabilityPct}%</strong>
          </div>
          <div className="memory-meter-bar">
            <div className="memory-meter-fill" style={{ width: `${stabilityPct}%` }} />
          </div>
        </div>
      )}

      <h3 style={{ fontSize: '0.84rem', color: 'var(--accent-brass)', margin: '0.6rem 0 0.3rem' }}>
        {t.facts}
      </h3>
      <ul className="facts-list" style={{ fontSize: '0.83rem', margin: '0.25rem 0 0.75rem' }}>
        {exhibit.facts.map((f, i) => (
          <li key={i}>{f[lang]}</li>
        ))}
      </ul>

      {exhibit.scientificNuance && (
        <div className="nuance-box" style={{ fontSize: '0.8rem', padding: '0.6rem 0.75rem' }}>
          <strong>{t.nuance} : </strong>
          {exhibit.scientificNuance[lang]}
        </div>
      )}

      {isFuture && (
        <button
          type="button"
          className={`btn ${isRestored ? 'btn-eco-active' : 'btn-primary'}`}
          style={{ width: '100%' }}
          onClick={() => {
            restoreMemory(exhibit.id);
            spatialAudio.playRestoreChime();
          }}
          disabled={isRestored}
        >
          {isRestored ? t.stabilized : t.stabilize}
        </button>
      )}

      <button
        type="button"
        className="btn"
        style={{ width: '100%', marginTop: '0.5rem' }}
        onClick={() => spatialAudio.speakText(`${exhibit.title[lang]}. ${exhibit.summary[lang]}`, lang)}
      >
        {t.listen}
      </button>

      <p className="license-meta" style={{ fontSize: '0.75rem', marginTop: '0.75rem' }}>
        <strong>{t.license} : </strong>
        {exhibit.asset.license.code} — {exhibit.asset.license.attribution}
      </p>
    </aside>
  );
}
