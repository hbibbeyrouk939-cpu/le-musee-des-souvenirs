import { useEffect, useState } from 'react';
import { EXHIBITS, WINGS, WingId } from '../data/exhibits';
import { QualityTier, useMuseumStore } from '../store/useMuseumStore';
import { ExhibitDrawer } from './ExhibitDrawer';
import { MiniMapPOI } from './MiniMapPOI';

const COPY = {
  fr: {
    rotunda: 'Rotonde 2026',
    prev: 'Précédent',
    next: 'Suivant',
    stepForward: 'Avancer (0,8 m)',
    turnLeft: 'Pivoter à gauche (22,5°)',
    turnRight: 'Pivoter à droite (22,5°)',
    tourStart: 'Visite 60s',
    tourStop: 'Pause visite',
    enterFirst: 'Entrer',
    details: 'Détails',
    roomsLabel: 'Ailes & Visite',
    menuAria: 'Ailes et options',
  },
  ar: {
    rotunda: 'القبة 2026',
    prev: 'السابق',
    next: 'التالي',
    stepForward: 'تقدّم (0.8 م)',
    turnLeft: 'دوران يسار (22.5°)',
    turnRight: 'دوران يمين (22.5°)',
    tourStart: 'جولة 60ث',
    tourStop: 'إيقاف الجولة',
    enterFirst: 'ابدأ الجولة',
    details: 'التفاصيل',
    roomsLabel: 'الأجنحة والجولة',
    menuAria: 'الأجنحة والخيارات',
  },
} as const;

export function NavigationHUD() {
  const {
    lang,
    isMobileDevice,
    activeWing,
    setActiveWing,
    activeExhibitId,
    focusedExhibitId,
    setActiveExhibit,
    requestFocusExhibit,
    stepExhibit,
    triggerStep,
    tourActive,
    setTourActive,
    qualityTier,
    setQualityTier,
  } = useMuseumStore();

  const [mobMenuOpen, setMobMenuOpen] = useState(false);
  const t = COPY[lang];

  const currentExhibitId = activeExhibitId ?? focusedExhibitId;
  const currentIndex = currentExhibitId
    ? EXHIBITS.findIndex((e) => e.id === currentExhibitId)
    : -1;
  const currentExhibit = currentIndex >= 0 ? EXHIBITS[currentIndex] : null;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape' && activeExhibitId) {
        setActiveExhibit(null);
      } else if (e.key === 'ArrowRight') {
        stepExhibit(1);
      } else if (e.key === 'ArrowLeft') {
        stepExhibit(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeExhibitId, setActiveExhibit, stepExhibit]);

  const handleMobileCenterAction = () => {
    setMobMenuOpen(false);
    if (!currentExhibit) {
      requestFocusExhibit(EXHIBITS[0].id, false);
    } else {
      setActiveExhibit(currentExhibit.id);
    }
  };

  if (isMobileDevice) {
    const wingObj = WINGS.find((w) => w.id === activeWing);
    const stationCode = currentExhibit
      ? `${String(currentIndex + 1).padStart(2, '0')}/${EXHIBITS.length}`
      : `01/${EXHIBITS.length}`;

    return (
      <>
        <ExhibitDrawer />

        {/* Compact floating exhibit title pill on mobile */}
        {!activeExhibitId && (
          <div className="mob-stage-banner" aria-live="polite">
            <span className="mob-stage-eyebrow">
              {currentExhibit
                ? `${stationCode} · ${currentExhibit.yearLabel}`
                : wingObj
                  ? wingObj.shortName[lang]
                  : t.rotunda}
            </span>
            <strong className="mob-stage-title">
              {currentExhibit
                ? currentExhibit.title[lang]
                : lang === 'fr'
                  ? 'La Coupole des Souvenirs'
                  : 'قبة الذاكرة المستعادة'}
            </strong>
          </div>
        )}

        {/* Simple single-row mobile navigation bar (matching the clean dock pattern) */}
        {!activeExhibitId && (
          <nav
            className={`mob-nav-dock ${mobMenuOpen ? 'is-open' : ''}`}
            aria-label={lang === 'fr' ? 'Navigation mobile 3D' : 'التنقل السريع 3D'}
          >
            {mobMenuOpen && (
              <div className="mob-nav-drawer">
                <p className="mob-drawer-label">{t.roomsLabel}</p>
                <div className="mob-drawer-grid">
                  <button
                    type="button"
                    className={`hud-chip ${activeWing === 'rotunda' && !currentExhibit ? 'is-active' : ''}`}
                    onClick={() => {
                      setActiveWing('rotunda');
                      setMobMenuOpen(false);
                    }}
                  >
                    {t.rotunda}
                  </button>
                  {WINGS.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      className={`hud-chip ${activeWing === w.id ? 'is-active' : ''}`}
                      onClick={() => {
                        setActiveWing(w.id as WingId);
                        setMobMenuOpen(false);
                      }}
                    >
                      {w.shortName[lang]}
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`hud-chip ${tourActive ? 'is-active' : ''}`}
                    onClick={() => {
                      setTourActive(!tourActive);
                      setMobMenuOpen(false);
                    }}
                  >
                    {tourActive ? t.tourStop : t.tourStart}
                  </button>
                </div>
              </div>
            )}

            <div className="mob-nav-row">
              <button
                type="button"
                className="mob-nav-round"
                onClick={() => {
                  setMobMenuOpen(false);
                  stepExhibit(-1, false);
                }}
                aria-label={t.prev}
              >
                {lang === 'ar' ? '→' : '←'}
              </button>

              <button
                type="button"
                className="mob-nav-primary"
                onClick={handleMobileCenterAction}
              >
                {currentExhibit
                  ? `${stationCode} · ${t.details}`
                  : `${t.enterFirst} · ${stationCode}`}
              </button>

              <button
                type="button"
                className="mob-nav-round"
                onClick={() => {
                  setMobMenuOpen(false);
                  stepExhibit(1, false);
                }}
                aria-label={t.next}
              >
                {lang === 'ar' ? '←' : '→'}
              </button>

              <button
                type="button"
                className={`mob-nav-round ${mobMenuOpen ? 'is-active' : ''}`}
                aria-expanded={mobMenuOpen}
                aria-label={t.menuAria}
                onClick={() => setMobMenuOpen((v) => !v)}
              >
                {mobMenuOpen ? '✕' : '☰'}
              </button>
            </div>
          </nav>
        )}
      </>
    );
  }

  return (
    <>
      <MiniMapPOI />
      <ExhibitDrawer />

      {/* Desktop Bottom Responsive Navigation HUD */}
      <nav
        className="hud-bottom-bar"
        aria-label={lang === 'fr' ? 'Navigation du musée 3D' : 'التنقل داخل المتحف 3D'}
      >
        <div className="hud-group" role="group" aria-label={lang === 'fr' ? 'Salles' : 'الأجنحة'}>
          <button
            type="button"
            className={`hud-chip ${activeWing === 'rotunda' ? 'is-active' : ''}`}
            aria-pressed={activeWing === 'rotunda'}
            onClick={() => setActiveWing('rotunda')}
          >
            {t.rotunda}
          </button>
          {WINGS.map((w) => (
            <button
              key={w.id}
              type="button"
              className={`hud-chip ${activeWing === w.id ? 'is-active' : ''}`}
              aria-pressed={activeWing === w.id}
              onClick={() => setActiveWing(w.id as WingId)}
            >
              {w.shortName[lang]}
            </button>
          ))}
        </div>

        <div
          className="hud-group"
          role="group"
          aria-label={lang === 'fr' ? 'Parcourir les œuvres' : 'التنقل بين المعروضات'}
        >
          <button
            type="button"
            className={`hud-chip ${tourActive ? 'is-active' : ''}`}
            aria-pressed={tourActive}
            onClick={() => setTourActive(!tourActive)}
          >
            {tourActive ? t.tourStop : t.tourStart}
          </button>
          <button
            type="button"
            className="hud-chip"
            onClick={() => stepExhibit(-1)}
            aria-label={t.prev}
          >
            ‹ {t.prev}
          </button>
          <button
            type="button"
            className="hud-chip"
            onClick={() => stepExhibit(1)}
            aria-label={t.next}
          >
            {t.next} ›
          </button>
        </div>

        <div
          className="hud-group"
          role="group"
          aria-label={lang === 'fr' ? 'Déplacement par pas' : 'حركة متقطعة'}
        >
          <button
            type="button"
            className="hud-chip"
            onClick={() => triggerStep('turnLeft')}
            aria-label={t.turnLeft}
            title={t.turnLeft}
          >
            ↺ 22.5°
          </button>
          <button
            type="button"
            className="hud-chip"
            onClick={() => triggerStep('forward')}
            aria-label={t.stepForward}
            title={t.stepForward}
          >
            ▲ 0.8m
          </button>
          <button
            type="button"
            className="hud-chip"
            onClick={() => triggerStep('turnRight')}
            aria-label={t.turnRight}
            title={t.turnRight}
          >
            ↻ 22.5°
          </button>
        </div>

        {/* Phase 6 Instant Kill-Switch (Ultra / Balanced / Eco 2D) */}
        <div
          className="hud-group"
          role="group"
          aria-label={lang === 'fr' ? 'Qualité graphique (Kill-Switch)' : 'جودة العرض'}
        >
          {(['ultra', 'balanced', 'eco2d'] as QualityTier[]).map((tier) => (
            <button
              key={tier}
              type="button"
              className={`hud-chip ${qualityTier === tier ? 'is-active' : ''}`}
              aria-pressed={qualityTier === tier}
              onClick={() => setQualityTier(tier)}
            >
              {tier === 'ultra' ? 'Ultra' : tier === 'balanced' ? 'Balanced' : 'Eco 2D'}
            </button>
          ))}
        </div>
      </nav>
    </>
  );
}
