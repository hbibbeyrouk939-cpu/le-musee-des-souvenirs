import { useEffect } from 'react';
import { WINGS, WingId } from '../data/exhibits';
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
  },
} as const;

export function NavigationHUD() {
  const {
    lang,
    activeWing,
    setActiveWing,
    activeExhibitId,
    setActiveExhibit,
    stepExhibit,
    triggerStep,
    tourActive,
    setTourActive,
    qualityTier,
    setQualityTier,
  } = useMuseumStore();

  const t = COPY[lang];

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

  return (
    <>
      <MiniMapPOI />
      <ExhibitDrawer />

      {/* Bottom Responsive Navigation HUD (Room Picker + Prev/Next + WCAG 2.2 SC 2.5.7 Step Buttons) */}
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
