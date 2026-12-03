import { useEffect, useState } from 'react';
import { spatialAudio, SpeechState } from '../audio/SpatialAudioEngine';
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
    listen: 'Écouter le guide audio',
    stopAudio: 'Arrêter l’audio',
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
    listen: 'استمع للدليل الصوتي',
    stopAudio: 'إيقاف الصوت',
  },
} as const;

export function ExhibitDrawer() {
  const { lang, activeExhibitId, setActiveExhibit, restoredIds, restoreMemory } = useMuseumStore();
  const [speech, setSpeech] = useState<SpeechState>(() => spatialAudio.getSpeechState());

  useEffect(() => {
    return spatialAudio.subscribeSpeech(setSpeech);
  }, []);

  if (!activeExhibitId) return null;
  const exhibit = EXHIBITS.find((e) => e.id === activeExhibitId);
  if (!exhibit) return null;

  const t = COPY[lang];
  const isFuture = exhibit.era === 'future';
  const isRestored = restoredIds.includes(exhibit.id);
  const isSpeakingThis = speech.playing && speech.exhibitId === exhibit.id;
  const stabilityPct = !isFuture || isRestored ? 100 : 38;

  return (
    <aside className="hud-exhibit-card" aria-label={exhibit.title[lang]} role="region">
      {/* Photorealistic 16:9 Exhibition Visual */}
      <div className="drawer-media-wrap">
        <img
          src={exhibit.imagePath}
          alt={exhibit.title[lang]}
          className={`drawer-media-img ${isFuture && !isRestored ? 'is-fading-visual' : ''}`}
        />
        <button
          type="button"
          className="btn drawer-close-floating"
          onClick={() => setActiveExhibit(null)}
          aria-label={t.close}
        >
          ✕
        </button>
        <div className="drawer-media-badges">
          <span className={`badge-pill ${isFuture ? 'badge-future' : 'badge-past'}`}>
            {exhibit.yearLabel}
          </span>
          <span className={`badge-pill ${isFuture ? 'badge-future' : ''}`}>
            {isFuture ? (isRestored ? t.fixedState : t.fadingState) : t.archiveState}
          </span>
        </div>
      </div>

      <div className="drawer-body-inner">
        <h2
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.42rem',
            margin: '0.2rem 0 0.4rem',
            lineHeight: 1.2,
          }}
        >
          {exhibit.title[lang]}
        </h2>

        <p className="exhibit-metric" style={{ marginBottom: '0.55rem' }}>
          {exhibit.keyMetric[lang]}
        </p>

        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: '0 0 0.7rem' }}>
          {exhibit.summary[lang]}
        </p>

        {isFuture && (
          <div
            style={{
              margin: '0.65rem 0',
              padding: '0.6rem 0.75rem',
              borderRadius: '0.75rem',
              background: 'rgba(103, 232, 237, 0.08)',
              border: '1px solid rgba(103, 232, 237, 0.28)',
            }}
          >
            <div className="memory-meter-row" style={{ fontSize: '0.78rem', marginBottom: '0.35rem' }}>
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

        <h3 style={{ fontSize: '0.82rem', color: 'var(--accent-brass)', margin: '0.55rem 0 0.25rem' }}>
          {t.facts}
        </h3>
        <ul className="facts-list" style={{ fontSize: '0.82rem', margin: '0.2rem 0 0.7rem' }}>
          {exhibit.facts.map((f, i) => (
            <li key={i}>{f[lang]}</li>
          ))}
        </ul>

        {exhibit.scientificNuance && (
          <div className="nuance-box" style={{ fontSize: '0.79rem', padding: '0.55rem 0.7rem' }}>
            <strong>{t.nuance} : </strong>
            {exhibit.scientificNuance[lang]}
          </div>
        )}

        <button
          type="button"
          className={`btn ${isSpeakingThis ? 'btn-eco-active' : 'btn-primary'}`}
          style={{ width: '100%', marginTop: '0.5rem' }}
          onClick={() =>
            spatialAudio.playExhibitNarration(
              exhibit.id,
              lang,
              `${exhibit.title[lang]}. ${exhibit.summary[lang]}`
            )
          }
        >
          <span className={`audio-eq ${isSpeakingThis ? 'is-playing' : ''}`} aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span>{isSpeakingThis ? t.stopAudio : t.listen}</span>
        </button>

        {isFuture && (
          <button
            type="button"
            className={`btn ${isRestored ? 'btn-eco-active' : ''}`}
            style={{ width: '100%', marginTop: '0.5rem' }}
            onClick={() => {
              restoreMemory(exhibit.id);
              spatialAudio.playRestoreChime();
            }}
            disabled={isRestored}
          >
            {isRestored ? t.stabilized : t.stabilize}
          </button>
        )}

        <p className="license-meta" style={{ fontSize: '0.74rem', marginTop: '0.7rem' }}>
          <strong>{t.license} : </strong>
          {exhibit.asset.license.code} — {exhibit.asset.license.attribution}
        </p>
      </div>
    </aside>
  );
}
