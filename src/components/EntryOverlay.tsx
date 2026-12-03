import { useEffect, useRef } from 'react';
import { useMuseumStore } from '../store/useMuseumStore';

const COPY = {
  fr: {
    eyebrow: "La Nuit de l'Info 2026 — 20ème Édition (2006–2046)",
    title: 'Le Musée des Souvenirs Retrouvés',
    lead: "Revenu de 2046 alors que vos souvenirs du futur commencent déjà à s'effacer, explorez 12 réussites documentées de l'Humanité réparties dans 4 ailes thématiques et stabilisez les 6 mémoires de 2046.",
    tourBtn: 'Visite Guidée Express (60s)',
    freeBtn: 'Exploration Libre (3D)',
    freeBtn2D: 'Exploration Libre (3D Léger)',
    ecoBtn: 'Rotonde 2D Fluide / Accessibilité',
    mobileNote: 'Coupole 3D allégée pour mobile avec boutons de navigation simples (← / Détails / →) et voix humaines multi-narrateurs.',
    langBtn: 'العربية',
  },
  ar: {
    eyebrow: 'ليلة المعلوماتية 2026 — النسخة العشرون (2006–2046)',
    title: 'متحف الذاكرة المستعادة',
    lead: 'بعد عودتك من عام 2046 وقبل أن تتلاشى ذكريات المستقبل، استكشف 12 إنجازاً موثقاً للبشرية موزعة على 4 أجنحة موضوعاتية وثبّت ذكريات 2046 الست.',
    tourBtn: 'جولة سينمائية سريعة (60 ثانية)',
    freeBtn: 'استكشاف حر (3D)',
    freeBtn2D: 'استكشاف حر (3D خفيف)',
    ecoBtn: 'القبة 2D السلسة / الوصول',
    mobileNote: 'تجربة القبة 3D خفيفة ومخصصة للهاتف مع أزرار تنقل بسيطة (← / التفاصيل / →) وأصوات متعددة طبيعية.',
    langBtn: 'Français',
  },
} as const;

export function EntryOverlay() {
  const { entered, isMobileDevice, lang, toggleLang, enterMuseum } = useMuseumStore();
  const dialogRef = useRef<HTMLDivElement>(null);
  const firstBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (entered) return;
    firstBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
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

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [entered]);

  if (entered) return null;

  const t = COPY[lang];

  return (
    <div
      className="entry-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-museum-title"
    >
      <div className="entry-card" ref={dialogRef}>
        <p className="entry-eyebrow">
          <span className="brand-dot" aria-hidden="true" />
          <span>{t.eyebrow}</span>
        </p>

        <h1 id="entry-museum-title" className="entry-title">
          {t.title}
        </h1>

        <p className="entry-lead">{t.lead}</p>

        {isMobileDevice ? (
          <>
            <div className="entry-actions">
              <button
                ref={firstBtnRef}
                type="button"
                className="btn btn-primary"
                onClick={() => enterMuseum({ force2D: false, startTour: true, enableAudio: true })}
              >
                {t.tourBtn}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => enterMuseum({ force2D: false, startTour: false, enableAudio: true })}
              >
                {t.freeBtn2D}
              </button>
            </div>
            <div className="entry-footer-row">
              <button type="button" className="btn" onClick={toggleLang}>
                {t.langBtn}
              </button>
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0.85rem auto 0', maxWidth: '48ch' }}>
              {t.mobileNote}
            </p>
          </>
        ) : (
          <>
            <div className="entry-actions">
              <button
                ref={firstBtnRef}
                type="button"
                className="btn btn-primary"
                onClick={() => enterMuseum({ startTour: true, enableAudio: true })}
              >
                {t.tourBtn}
              </button>

              <button
                type="button"
                className="btn"
                onClick={() => enterMuseum({ startTour: false, enableAudio: true })}
              >
                {t.freeBtn}
              </button>
            </div>

            <div className="entry-footer-row">
              <button
                type="button"
                className="btn btn-eco-active"
                onClick={() => enterMuseum({ force2D: true, enableAudio: false })}
              >
                {t.ecoBtn}
              </button>

              <button type="button" className="btn" onClick={toggleLang}>
                {t.langBtn}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
