import { TouchEvent, useEffect, useMemo, useRef, useState } from 'react';
import { spatialAudio, SpeechState } from '../audio/SpatialAudioEngine';
import {
  EXHIBITS,
  Exhibit,
  TOTAL_FUTURE_MEMORIES,
  WINGS,
  WingId,
} from '../data/exhibits';
import { useMuseumStore } from '../store/useMuseumStore';
import { InteractiveMuseum2D } from './InteractiveMuseum2D';

const COPY = {
  fr: {
    backToRotunda: '← Retour à la Rotonde 2D interactive',
    heading: 'Galerie Éditoriale 2D HD & Accessibilité (RGAA)',
    sub: 'Parcourez les 12 réussites documentées (2006–2046) en liste accessible sans WebGL, avec guide audio multi-voix et navigation 100 % clavier.',
    memoryProgress: 'Mémoire 2046 restaurée',
    allEras: 'Toutes les époques (12)',
    pastEra: 'Passé 2006–2026 (6)',
    futureEra: 'Futur 2026–2046 (6)',
    allWings: 'Toutes les ailes',
    pioneers: 'Parcours Pionnières',
    inspect: 'Explorer la fiche',
    stabilize: 'Stabiliser ce souvenir',
    stabilized: 'Mémoire fixée ✓',
    fadingBadge: 'Effacement (2046)',
    fixedBadge: 'Mémoire fixée',
    pastBadge: 'Archive 2006–2026',
    factsHeading: '3 Faits & Chiffres Vérifiés',
    nuanceHeading: 'Rigueur scientifique & limites',
    licenseHeading: 'Licence & Traçabilité',
    listen: 'Écouter le guide',
    stopAudio: 'Arrêter l’audio',
    close: 'Fermer',
    prev: 'Œuvre précédente',
    next: 'Œuvre suivante',
    swipeHint: 'Glissez ou utilisez les flèches pour explorer la vitrine cinématique',
    ecoFooter: 'Déclaration RGESN 2024 : contexte WebGL démonté (0 KB 3D), audio chargé à la demande, images WebP optimisées, contraste ≥ 4,5:1.',
    resetMemories: 'Réinitialiser les souvenirs',
    empty: 'Aucune réalisation ne correspond à ce filtre.',
  },
  ar: {
    backToRotunda: '← العودة إلى القبة التفاعلية 2D',
    heading: 'القائمة الميسّرة والمعرض البصري 2D (RGAA)',
    sub: 'استكشف الإنجازات الـ 12 الموثّقة (2006–2046) كقائمة ميسّرة دون WebGL، مع دليل صوتي بأصوات رجالية ونسائية متنوعة.',
    memoryProgress: 'ذكريات 2046 المستعادة',
    allEras: 'جميع الحقب (12)',
    pastEra: 'الماضي 2006–2026 (6)',
    futureEra: 'المستقبل 2026–2046 (6)',
    allWings: 'جميع الأجنحة',
    pioneers: 'مسار الرائدات',
    inspect: 'عرض التفاصيل',
    stabilize: 'تثبيت هذه الذكرى',
    stabilized: 'ذكرى مثبّتة ✓',
    fadingBadge: 'ذاكرة متلاشية (2046)',
    fixedBadge: 'ذكرى مثبّتة',
    pastBadge: 'أرشيف 2006–2026',
    factsHeading: '3 حقائق وأرقام موثّقة',
    nuanceHeading: 'الضبط العلمي والحدود الواقعية',
    licenseHeading: 'الترخيص والإسناد القانوني',
    listen: 'استمع للدليل الصوتي',
    stopAudio: 'إيقاف الصوت',
    close: 'إغلاق',
    prev: 'التحفة السابقة',
    next: 'التحفة التالية',
    swipeHint: 'اسحب يميناً أو يساراً لتصفّح العرض السينمائي للتحف',
    ecoFooter: 'إقرار RGESN 2024: سياق WebGL متوقف كلياً (0 KB 3D)، تحميل الصوت عند الطلب، صور WebP مضغوطة، وتباين ≥ 4.5:1.',
    resetMemories: 'إعادة ضبط الذكريات',
    empty: 'لا توجد معروضات مطابقة لهذا الفلتر.',
  },
} as const;

function AudioWaveBars({ active }: { active: boolean }) {
  return (
    <span className={`audio-eq ${active ? 'is-playing' : ''}`} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

export function AccessibleMuseum2D() {
  const [viewMode, setViewMode] = useState<'rotunda' | 'list'>('rotunda');

  const {
    lang,
    activeWing,
    setActiveWing,
    eraFilter,
    setEraFilter,
    pioneersOnly,
    togglePioneersOnly,
    activeExhibitId,
    setActiveExhibit,
    restoredIds,
    restoreMemory,
    resetMemories,
  } = useMuseumStore();

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const touchStartX = useRef<number | null>(null);
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [speech, setSpeech] = useState<SpeechState>(() => spatialAudio.getSpeechState());
  const t = COPY[lang];

  useEffect(() => {
    return spatialAudio.subscribeSpeech(setSpeech);
  }, []);

  const filteredExhibits = useMemo(() => {
    return EXHIBITS.filter((ex) => {
      if (eraFilter !== 'all' && ex.era !== eraFilter) return false;
      if (activeWing !== 'rotunda' && ex.wing !== activeWing) return false;
      if (pioneersOnly && !ex.isPioneer) return false;
      return true;
    });
  }, [eraFilter, activeWing, pioneersOnly]);

  useEffect(() => {
    setSpotlightIndex(0);
  }, [eraFilter, activeWing, pioneersOnly]);

  const safeSpotlightIdx =
    filteredExhibits.length > 0 ? spotlightIndex % filteredExhibits.length : 0;
  const spotlightExhibit: Exhibit | null = filteredExhibits[safeSpotlightIdx] ?? null;

  const activeExhibit: Exhibit | null = useMemo(
    () => EXHIBITS.find((e) => e.id === activeExhibitId) ?? null,
    [activeExhibitId]
  );

  useEffect(() => {
    if (viewMode !== 'list' || !activeExhibit) return;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveExhibit(null);
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, activeExhibit, setActiveExhibit]);

  // Default 2D experience is the 1-to-1 Spatial Interactive 2D Rotunda (exact mirror of 3D desktop!)
  if (viewMode === 'rotunda') {
    return <InteractiveMuseum2D onSwitchToList={() => setViewMode('list')} />;
  }

  const stepSpotlight = (delta: number) => {
    if (filteredExhibits.length === 0) return;
    setSpotlightIndex((prev) => (prev + delta + filteredExhibits.length) % filteredExhibits.length);
  };

  const handleTouchStart = (e: TouchEvent<HTMLElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(diff) > 42) {
      stepSpotlight(diff < 0 ? 1 : -1);
    }
  };

  const handleListen = (ex: Exhibit) => {
    spatialAudio.playExhibitNarration(
      ex.id,
      lang,
      `${ex.title[lang]}. ${ex.summary[lang]}`
    );
  };

  const restoredPercent = Math.round((restoredIds.length / TOTAL_FUTURE_MEMORIES) * 100);
  const ambientColor = spotlightExhibit?.spatial.accentHex ?? '#e0bc75';

  return (
    <main
      id="main-content"
      className="museum-2d museum-2d-cinema"
      tabIndex={-1}
      style={{ ['--cinema-accent' as string]: ambientColor }}
    >
      <div className="cinema-ambient-backdrop" aria-hidden="true" />

      <div style={{ marginBottom: '1rem' }}>
        <button type="button" className="btn btn-primary" onClick={() => setViewMode('rotunda')}>
          {t.backToRotunda}
        </button>
      </div>

      <section className="museum-2d-hero" aria-labelledby="museum-2d-title">
        <div>
          <h1 id="museum-2d-title">{t.heading}</h1>
          <p>{t.sub}</p>
        </div>

        <div className="memory-meter-card" aria-label={t.memoryProgress}>
          <div className="memory-meter-row">
            <span>{t.memoryProgress}</span>
            <strong>
              {restoredIds.length} / {TOTAL_FUTURE_MEMORIES}
            </strong>
          </div>
          <div
            className="memory-meter-bar"
            role="progressbar"
            aria-valuenow={restoredIds.length}
            aria-valuemin={0}
            aria-valuemax={TOTAL_FUTURE_MEMORIES}
          >
            <div className="memory-meter-fill" style={{ width: `${restoredPercent}%` }} />
          </div>
        </div>
      </section>

      <section className="filters-bar" aria-label="Filtres du musée">
        <button type="button" className="filter-chip" aria-pressed={eraFilter === 'all'} onClick={() => setEraFilter('all')}>
          {t.allEras}
        </button>
        <button type="button" className="filter-chip" aria-pressed={eraFilter === 'past'} onClick={() => setEraFilter('past')}>
          {t.pastEra}
        </button>
        <button type="button" className="filter-chip" aria-pressed={eraFilter === 'future'} onClick={() => setEraFilter('future')}>
          {t.futureEra}
        </button>
        <button type="button" className="filter-chip" aria-pressed={pioneersOnly} onClick={togglePioneersOnly}>
          {t.pioneers}
        </button>
      </section>

      <section className="filters-bar" aria-label="Ailes thématiques">
        <button type="button" className="filter-chip" aria-pressed={activeWing === 'rotunda'} onClick={() => setActiveWing('rotunda')}>
          {t.allWings}
        </button>
        {WINGS.map((w) => (
          <button
            key={w.id}
            type="button"
            className="filter-chip"
            aria-pressed={activeWing === w.id}
            onClick={() => setActiveWing(w.id as WingId)}
          >
            {w.shortName[lang]}
          </button>
        ))}
      </section>

      {spotlightExhibit && (() => {
        const isFuture = spotlightExhibit.era === 'future';
        const isRestored = restoredIds.includes(spotlightExhibit.id);
        const isSpeakingThis = speech.playing && speech.exhibitId === spotlightExhibit.id;
        const wingMeta = WINGS.find((w) => w.id === spotlightExhibit.wing);

        return (
          <section
            className="cinema-stage"
            aria-label={spotlightExhibit.title[lang]}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div className="cinema-stage-visual">
              <img
                key={spotlightExhibit.id}
                src={spotlightExhibit.imagePath}
                alt={spotlightExhibit.title[lang]}
                className={`cinema-stage-img ${isFuture && !isRestored ? 'is-fading-visual' : ''}`}
              />
              <div className="cinema-stage-scrim" aria-hidden="true" />
              <div className="cinema-stage-top-row">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  <span className={`badge-pill ${isFuture ? 'badge-future' : 'badge-past'}`}>
                    {spotlightExhibit.yearLabel}
                  </span>
                  <span className="badge-pill">{wingMeta?.shortName[lang]}</span>
                </div>
                <span className="cinema-counter">
                  {safeSpotlightIdx + 1} / {filteredExhibits.length}
                </span>
              </div>

              <button type="button" className="cinema-nav-btn cinema-nav-prev" onClick={() => stepSpotlight(-1)} aria-label={t.prev}>
                ‹
              </button>
              <button type="button" className="cinema-nav-btn cinema-nav-next" onClick={() => stepSpotlight(1)} aria-label={t.next}>
                ›
              </button>

              <div className="cinema-stage-caption">
                <h2 className="cinema-stage-title">{spotlightExhibit.title[lang]}</h2>
                <p className="cinema-stage-metric">{spotlightExhibit.keyMetric[lang]}</p>
                <p className="cinema-stage-summary">{spotlightExhibit.summary[lang]}</p>

                <div className="cinema-stage-actions">
                  <button
                    type="button"
                    className={`btn ${isSpeakingThis ? 'btn-eco-active' : 'btn-primary'}`}
                    onClick={() => handleListen(spotlightExhibit)}
                  >
                    <AudioWaveBars active={isSpeakingThis} />
                    <span>{isSpeakingThis ? t.stopAudio : t.listen}</span>
                  </button>
                  <button type="button" className="btn" onClick={() => setActiveExhibit(spotlightExhibit.id)}>
                    {t.inspect}
                  </button>
                  {isFuture && (
                    <button
                      type="button"
                      className={`btn ${isRestored ? 'btn-eco-active' : ''}`}
                      onClick={() => {
                        restoreMemory(spotlightExhibit.id);
                        spatialAudio.playRestoreChime();
                      }}
                      disabled={isRestored}
                    >
                      {isRestored ? t.stabilized : t.stabilize}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="cinema-reel" role="tablist" aria-label={t.swipeHint}>
              {filteredExhibits.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeSpotlightIdx}
                  className={`cinema-reel-item ${idx === safeSpotlightIdx ? 'is-active' : ''}`}
                  onClick={() => setSpotlightIndex(idx)}
                  title={item.title[lang]}
                >
                  <img src={item.imagePath} alt="" loading="lazy" />
                  <span>{item.yearLabel}</span>
                </button>
              ))}
            </div>
          </section>
        );
      })()}

      {filteredExhibits.length === 0 ? (
        <p>{t.empty}</p>
      ) : (
        <section className="exhibits-grid" aria-label="Liste des réalisations">
          {filteredExhibits.map((ex, idx) => {
            const isFuture = ex.era === 'future';
            const isRestored = restoredIds.includes(ex.id);
            const isSpeakingThis = speech.playing && speech.exhibitId === ex.id;
            const wingMeta = WINGS.find((w) => w.id === ex.wing);

            return (
              <article
                key={ex.id}
                className={`exhibit-card exhibit-card-rich exhibit-card-living ${
                  isFuture ? 'is-future' : ''
                } ${isRestored ? 'is-restored' : ''}`}
                style={{ ['--card-accent' as string]: ex.spatial.accentHex }}
              >
                <div
                  className="card-media-box"
                  onClick={() => {
                    setSpotlightIndex(idx);
                    setActiveExhibit(ex.id);
                  }}
                  role="presentation"
                >
                  <img
                    src={ex.imagePath}
                    alt={ex.title[lang]}
                    loading="lazy"
                    className={`card-media-img ${isFuture && !isRestored ? 'is-fading-visual' : ''}`}
                  />
                  <div className="card-media-sheen" aria-hidden="true" />
                  <div className="card-media-overlay">
                    <span className={`badge-pill ${isFuture ? 'badge-future' : 'badge-past'}`}>
                      {ex.yearLabel}
                    </span>
                    {isFuture && (
                      <span className="badge-pill badge-future">
                        {isRestored ? t.fixedBadge : t.fadingBadge}
                      </span>
                    )}
                  </div>
                </div>

                <div className="card-rich-body">
                  <div>
                    <span className="badge-pill" style={{ fontSize: '0.72rem' }}>
                      {wingMeta?.shortName[lang]}
                    </span>
                    <h2 style={{ marginTop: '0.55rem' }}>{ex.title[lang]}</h2>
                    <p className="exhibit-metric" style={{ marginTop: '0.4rem' }}>
                      {ex.keyMetric[lang]}
                    </p>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '0.45rem 0 0' }}>
                      {ex.subtitle[lang]}
                    </p>
                  </div>

                  <div className="card-actions" style={{ marginTop: '0.85rem' }}>
                    <button
                      type="button"
                      className={`btn ${isSpeakingThis ? 'btn-eco-active' : ''}`}
                      onClick={() => handleListen(ex)}
                    >
                      <AudioWaveBars active={isSpeakingThis} />
                      <span>{isSpeakingThis ? t.stopAudio : t.listen}</span>
                    </button>
                    <button type="button" className="btn" onClick={() => setActiveExhibit(ex.id)}>
                      {t.inspect}
                    </button>
                    {isFuture && (
                      <button
                        type="button"
                        className={`btn ${isRestored ? 'btn-eco-active' : 'btn-primary'}`}
                        onClick={() => {
                          restoreMemory(ex.id);
                          spatialAudio.playRestoreChime();
                        }}
                        disabled={isRestored}
                      >
                        {isRestored ? t.stabilized : t.stabilize}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      <footer className="eco-footer">
        <span>{t.ecoFooter}</span>
        {restoredIds.length > 0 && (
          <button type="button" className="btn" onClick={resetMemories}>
            {t.resetMemories}
          </button>
        )}
      </footer>

      {activeExhibit && (() => {
        const isSpeakingActive = speech.playing && speech.exhibitId === activeExhibit.id;
        return (
          <div
            className="dialog-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="exhibit-dialog-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setActiveExhibit(null);
            }}
          >
            <div className="dialog-card dialog-card-rich" ref={dialogRef}>
              <div className="drawer-media-wrap">
                <img
                  src={activeExhibit.imagePath}
                  alt={activeExhibit.title[lang]}
                  className={`drawer-media-img ${
                    activeExhibit.era === 'future' && !restoredIds.includes(activeExhibit.id)
                      ? 'is-fading-visual'
                      : ''
                  }`}
                />
                <button
                  ref={closeBtnRef}
                  type="button"
                  className="btn drawer-close-floating"
                  onClick={() => setActiveExhibit(null)}
                  aria-label={t.close}
                >
                  ✕
                </button>
              </div>
              <div className="dialog-rich-content">
                <h2 id="exhibit-dialog-title" style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', margin: '0 0 0.4rem' }}>
                  {activeExhibit.title[lang]}
                </h2>
                <p className="exhibit-metric" style={{ marginBottom: '0.75rem' }}>
                  {activeExhibit.keyMetric[lang]}
                </p>
                <p style={{ color: 'var(--text-ivory)', margin: '0 0 1rem' }}>
                  {activeExhibit.summary[lang]}
                </p>
                <h3 style={{ fontSize: '0.92rem', color: 'var(--accent-brass)', margin: '0.85rem 0 0.4rem' }}>
                  {t.factsHeading}
                </h3>
                <ul className="facts-list">
                  {activeExhibit.facts.map((fact, idx) => (
                    <li key={idx}>{fact[lang]}</li>
                  ))}
                </ul>
                {activeExhibit.scientificNuance && (
                  <div className="nuance-box">
                    <strong>{t.nuanceHeading} : </strong>
                    {activeExhibit.scientificNuance[lang]}
                  </div>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '1rem' }}>
                  <button
                    type="button"
                    className={`btn ${isSpeakingActive ? 'btn-eco-active' : 'btn-primary'}`}
                    onClick={() => handleListen(activeExhibit)}
                  >
                    <AudioWaveBars active={isSpeakingActive} />
                    <span>{isSpeakingActive ? t.stopAudio : t.listen}</span>
                  </button>
                  {activeExhibit.era === 'future' && (
                    <button
                      type="button"
                      className={`btn ${restoredIds.includes(activeExhibit.id) ? 'btn-eco-active' : ''}`}
                      onClick={() => {
                        restoreMemory(activeExhibit.id);
                        spatialAudio.playRestoreChime();
                      }}
                      disabled={restoredIds.includes(activeExhibit.id)}
                    >
                      {restoredIds.includes(activeExhibit.id) ? t.stabilized : t.stabilize}
                    </button>
                  )}
                </div>
                <p className="license-meta">
                  <strong>{t.licenseHeading} : </strong>
                  {activeExhibit.asset.license.code} — {activeExhibit.asset.license.attribution}
                </p>
              </div>
            </div>
          </div>
        );
      })()}
    </main>
  );
}
