import { lazy, Suspense, useEffect, useState } from 'react';
import { spatialAudio } from './audio/SpatialAudioEngine';
import { AccessibleMuseum2D } from './components/AccessibleMuseum2D';
import { DefisJuryHub } from './components/DefisJuryHub';
import { EntryOverlay } from './components/EntryOverlay';
import { ActiveExtensionModal, ExtensionPorts } from './components/ExtensionPorts';
import { TOTAL_FUTURE_MEMORIES } from './data/exhibits';
import { useMuseumStore } from './store/useMuseumStore';

const MuseumCanvas = lazy(() => import('./scene/MuseumCanvas'));
const MobileMuseumCanvas = lazy(() => import('./scene/MobileMuseumCanvas'));

export function App() {
  const {
    mode,
    isMobileDevice,
    setIsMobileDevice,
    toggleMode,
    lang,
    toggleLang,
    entered,
    restoredIds,
    audioEnabled,
    setAudioEnabled,
    liveAnnouncement,
    setReducedMotion,
  } = useMuseumStore();

  const [juryOpen, setJuryOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.pathname === '/defis' || window.location.hash === '#defis';
  });
  const [activeExtension, setActiveExtension] = useState<ActiveExtensionModal>('none');

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 960 || window.matchMedia('(pointer: coarse)').matches;
      setIsMobileDevice(mobile);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, [setIsMobileDevice]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [setReducedMotion]);

  // Global keyboard shortcut: 'M' toggles spatial audio safely after user interaction
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key.toLowerCase() === 'm') {
        const next = !useMuseumStore.getState().audioEnabled;
        setAudioEnabled(next);
        spatialAudio.setEnabled(next);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setAudioEnabled]);

  const handleToggleAudio = () => {
    const next = !audioEnabled;
    setAudioEnabled(next);
    spatialAudio.setEnabled(next);
  };

  return (
    <>
      <a href="#main-content" className="skip-link">
        {lang === 'fr' ? 'Aller au contenu principal' : 'انتقل إلى المحتوى الرئيسي'}
      </a>

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <header className="top-bar">
        <div className="brand-lockup">
          <span className="brand-dot" aria-hidden="true" />
          <p className="brand-title">
            {lang === 'fr' ? 'Musée des Souvenirs Retrouvés' : 'متحف الذاكرة المستعادة'}
          </p>
          <span className="brand-tag">2006–2046</span>
        </div>

        <nav className="top-controls" aria-label={lang === 'fr' ? 'Contrôles principaux' : 'التحكم الرئيسي'}>
          <span className="badge-pill badge-future" aria-label="Mémoires 2046 restaurées">
            {lang === 'fr' ? 'Mémoire 2046' : 'ذاكرة 2046'} : {restoredIds.length}/{TOTAL_FUTURE_MEMORIES}
          </span>

          <button
            type="button"
            className={`btn ${audioEnabled ? 'btn-eco-active' : ''}`}
            aria-pressed={audioEnabled}
            onClick={handleToggleAudio}
            title="Raccourci : M"
          >
            {audioEnabled
              ? lang === 'fr'
                ? 'Son : On (M)'
                : 'الصوت: مفعل (M)'
              : lang === 'fr'
                ? 'Son : Off (M)'
                : 'الصوت: مغلق (M)'}
          </button>

          {!isMobileDevice && (
            <button
              type="button"
              className={`btn ${mode === '2d' ? 'btn-eco-active' : ''}`}
              aria-pressed={mode === '2d'}
              onClick={toggleMode}
            >
              {mode === '2d'
                ? lang === 'fr'
                  ? 'Passer en 3D'
                  : 'التبديل إلى 3D'
                : lang === 'fr'
                  ? 'Galerie 2D HD / Accessibilité'
                  : 'المعرض البصري 2D'}
            </button>
          )}

          <button type="button" className="btn" onClick={() => setJuryOpen(true)}>
            {lang === 'fr' ? 'Espace Jury /défis' : 'ركن التحكيم /défis'}
          </button>

          <button type="button" className="btn" onClick={toggleLang}>
            {lang === 'fr' ? 'العربية' : 'FR'}
          </button>
        </nav>
      </header>

      <EntryOverlay />

      {entered &&
        (mode === '2d' && !isMobileDevice ? (
          <AccessibleMuseum2D />
        ) : (
          <Suspense
            fallback={
              <main id="main-content" className="stage-3d-shell">
                <p>{lang === 'fr' ? 'Chargement de la Rotonde 3D…' : 'جاري تحميل القبة ثلاثية الأبعاد…'}</p>
              </main>
            }
          >
            {isMobileDevice ? <MobileMuseumCanvas /> : <MuseumCanvas />}
          </Suspense>
        ))}

      <DefisJuryHub
        open={juryOpen}
        onClose={() => setJuryOpen(false)}
        onOpenExtension={(ext) => setActiveExtension(ext)}
      />

      <ExtensionPorts
        activeModal={activeExtension}
        onClose={() => setActiveExtension('none')}
        onOpenTerminal={() => setActiveExtension('terminal')}
      />
    </>
  );
}

export default App;
