import { useEffect, useMemo, useRef } from 'react';
import { spatialAudio } from '../audio/SpatialAudioEngine';
import {
  EXHIBITS,
  Exhibit,
  TOTAL_FUTURE_MEMORIES,
  WINGS,
  WingId,
} from '../data/exhibits';
import { useMuseumStore } from '../store/useMuseumStore';

const COPY = {
  fr: {
    heading: 'Galerie Éditoriale 2D HD & Accessibilité',
    mobileBadge: 'Édition Mobile 2D Optimisée · L’expérience 3D WebGL est réservée aux ordinateurs',
    sub: 'Parcourez les 12 réussites documentées (2006–2046) en haute définition visuelle sans charge WebGL, avec navigation 100 % clavier (RGAA 4.1.2 / EcoIndex).',
    memoryProgress: 'Mémoire 2046 restaurée',
    allEras: 'Toutes les époques (12)',
    pastEra: 'Passé documenté 2006–2026 (6)',
    futureEra: 'Souvenirs 2026–2046 (6)',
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
    listen: 'Écouter la fiche (Web Speech)',
    close: 'Fermer',
    ecoFooter: 'Déclaration RGESN 2024 : contexte WebGL démonté (0 KB 3D), images WebP optimisées, contraste ≥ 4,5:1.',
    resetMemories: 'Réinitialiser les souvenirs',
    empty: 'Aucune réalisation ne correspond à ce filtre.',
  },
  ar: {
    heading: 'المعرض البصري 2D فائق الدقة وسهولة الوصول',
    mobileBadge: 'نسخة الهاتف المخصصة 2D · تجربة 3D الكاملة مخصصة للحاسوب لأفضل أداء',
    sub: 'استكشف الإنجازات الـ 12 الموثّقة (2006–2046) بصور متحفية شبه واقعية دون استهلاك WebGL، مع توافق تام مع لوحة المفاتيح وRGAA 4.1.2.',
    memoryProgress: 'ذكريات 2046 المستعادة',
    allEras: 'جميع الحقب (12)',
    pastEra: 'الماضي الموثّق 2006–2026 (6)',
    futureEra: 'ذكريات 2026–2046 (6)',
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
    listen: 'استمع للبطاقة (قراءة صوتية)',
    close: 'إغلاق',
    ecoFooter: 'إقرار RGESN 2024: سياق WebGL متوقف كلياً (0 KB 3D)، صور WebP مضغوطة، وتباين ≥ 4.5:1.',
    resetMemories: 'إعادة ضبط الذكريات',
    empty: 'لا توجد معروضات مطابقة لهذا الفلتر.',
  },
} as const;

export function AccessibleMuseum2D() {
  const {
    lang,
    isMobileDevice,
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
  const t = COPY[lang];

  const filteredExhibits = useMemo(() => {
    return EXHIBITS.filter((ex) => {
      if (eraFilter !== 'all' && ex.era !== eraFilter) return false;
      if (activeWing !== 'rotunda' && ex.wing !== activeWing) return false;
      if (pioneersOnly && !ex.isPioneer) return false;
      return true;
    });
  }, [eraFilter, activeWing, pioneersOnly]);

  const activeExhibit: Exhibit | null = useMemo(
    () => EXHIBITS.find((e) => e.id === activeExhibitId) ?? null,
    [activeExhibitId]
  );

  useEffect(() => {
    if (!activeExhibit) return;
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
  }, [activeExhibit, setActiveExhibit]);

  const restoredPercent = Math.round((restoredIds.length / TOTAL_FUTURE_MEMORIES) * 100);

  return (
    <main id="main-content" className="museum-2d" tabIndex={-1}>
      {isMobileDevice && (
        <div className="mobile-2d-banner" role="note">
          <span>{t.mobileBadge}</span>
        </div>
      )}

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

      {/* Era & Wing Filters */}
      <section className="filters-bar" aria-label="Filtres du musée">
        <button
          type="button"
          className="filter-chip"
          aria-pressed={eraFilter === 'all'}
          onClick={() => setEraFilter('all')}
        >
          {t.allEras}
        </button>
        <button
          type="button"
          className="filter-chip"
          aria-pressed={eraFilter === 'past'}
          onClick={() => setEraFilter('past')}
        >
          {t.pastEra}
        </button>
        <button
          type="button"
          className="filter-chip"
          aria-pressed={eraFilter === 'future'}
          onClick={() => setEraFilter('future')}
        >
          {t.futureEra}
        </button>
        <button
          type="button"
          className="filter-chip"
          aria-pressed={pioneersOnly}
          onClick={togglePioneersOnly}
        >
          {t.pioneers}
        </button>
      </section>

      <section className="filters-bar" aria-label="Ailes thématiques">
        <button
          type="button"
          className="filter-chip"
          aria-pressed={activeWing === 'rotunda'}
          onClick={() => setActiveWing('rotunda')}
        >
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

      {/* Photorealistic 2D Editorial Exhibits Grid */}
      {filteredExhibits.length === 0 ? (
        <p>{t.empty}</p>
      ) : (
        <section className="exhibits-grid" aria-label="Liste des réalisations">
          {filteredExhibits.map((ex) => {
            const isFuture = ex.era === 'future';
            const isRestored = restoredIds.includes(ex.id);
            const wingMeta = WINGS.find((w) => w.id === ex.wing);

            return (
              <article
                key={ex.id}
                className={`exhibit-card exhibit-card-rich ${isFuture ? 'is-future' : ''} ${
                  isRestored ? 'is-restored' : ''
                }`}
              >
                <div
                  className="card-media-box"
                  onClick={() => setActiveExhibit(ex.id)}
                  role="presentation"
                >
                  <img
                    src={ex.imagePath}
                    alt={ex.title[lang]}
                    loading="lazy"
                    className={`card-media-img ${isFuture && !isRestored ? 'is-fading-visual' : ''}`}
                  />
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
                      className="btn"
                      onClick={() => setActiveExhibit(ex.id)}
                    >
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

      {/* RGESN 2024 Footer */}
      <footer className="eco-footer">
        <span>{t.ecoFooter}</span>
        {restoredIds.length > 0 && (
          <button type="button" className="btn" onClick={resetMemories}>
            {t.resetMemories}
          </button>
        )}
      </footer>

      {/* Accessible Photorealistic Detail Modal with Focus Trap */}
      {activeExhibit && (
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
              <div className="drawer-media-badges">
                <span
                  className={`badge-pill ${
                    activeExhibit.era === 'future' ? 'badge-future' : 'badge-past'
                  }`}
                >
                  {activeExhibit.yearLabel}
                </span>
                <span className="badge-pill">
                  {activeExhibit.era === 'future'
                    ? restoredIds.includes(activeExhibit.id)
                      ? t.fixedBadge
                      : t.fadingBadge
                    : t.pastBadge}
                </span>
              </div>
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
                {activeExhibit.era === 'future' && (
                  <button
                    type="button"
                    className={`btn ${
                      restoredIds.includes(activeExhibit.id) ? 'btn-eco-active' : 'btn-primary'
                    }`}
                    onClick={() => {
                      restoreMemory(activeExhibit.id);
                      spatialAudio.playRestoreChime();
                    }}
                    disabled={restoredIds.includes(activeExhibit.id)}
                  >
                    {restoredIds.includes(activeExhibit.id) ? t.stabilized : t.stabilize}
                  </button>
                )}

                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    spatialAudio.speakText(
                      `${activeExhibit.title[lang]}. ${activeExhibit.summary[lang]}`,
                      lang
                    )
                  }
                >
                  {t.listen}
                </button>
              </div>

              <p className="license-meta">
                <strong>{t.licenseHeading} : </strong>
                {activeExhibit.asset.license.code} — {activeExhibit.asset.license.attribution}
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
