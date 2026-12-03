import { PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { spatialAudio } from '../audio/SpatialAudioEngine';
import {
  EXHIBITS,
  Exhibit,
  FallbackSculptureType,
  TOTAL_FUTURE_MEMORIES,
  WINGS,
  WingId,
} from '../data/exhibits';
import { TOUR_CHAPTERS } from '../scene/GuidedTourCurve';
import { EraFilter, useMuseumStore } from '../store/useMuseumStore';
import { ExhibitDrawer } from './ExhibitDrawer';

const WORLD_SIZE = 1520;
const WORLD_CENTER = WORLD_SIZE / 2; // 760
const SCALE_PX = 25; // 1 3D meter = 25px on 2D rotunda floor

const NEXT_FILTER: Record<EraFilter, EraFilter> = {
  all: 'past',
  past: 'future',
  future: 'all',
};

const WING_TARGETS_2D: Record<WingId | 'rotunda', { x: number; z: number; zoom: number }> = {
  rotunda: { x: 0, z: 0, zoom: 0.72 },
  'vie-sante': { x: 0, z: -13.5, zoom: 1.08 },
  'terre-climat': { x: 14.5, z: 0, zoom: 1.08 },
  'espace-energie': { x: 0, z: 15.2, zoom: 1.08 },
  'communs-ia': { x: -14.5, z: 0, zoom: 1.08 },
};

const COPY = {
  fr: {
    rotunda: 'Rotonde 2026',
    prev: 'Précédent',
    next: 'Suivant',
    tourStart: 'Visite 60s',
    tourStop: 'Pause visite',
    listView: 'Liste RGAA',
    eraAll: 'Toutes époques',
    eraPast: '2006–2026',
    eraFuture: '2026–2046',
    panHint: 'Glissez pour explorer la Rotonde · Touchez une œuvre ou le Chronoscope',
    chronoscopeTip: 'Chronoscope central : toucher pour filtrer les époques',
  },
  ar: {
    rotunda: 'القبة 2026',
    prev: 'السابق',
    next: 'التالي',
    tourStart: 'جولة 60ث',
    tourStop: 'إيقاف الجولة',
    listView: 'القائمة النصية',
    eraAll: 'كل الحقب',
    eraPast: '2006–2026',
    eraFuture: '2026–2046',
    panHint: 'اسحب للتجوّل داخل القبة · المس أي تحفة أو الكرونوسكوب المركزي',
    chronoscopeTip: 'الكرونوسكوب المركزي: المس لتبديل إضاءة الحقب',
  },
} as const;

function worldToPx(x3d: number, z3d: number): { x: number; y: number } {
  return {
    x: WORLD_CENTER + x3d * SCALE_PX,
    y: WORLD_CENTER + z3d * SCALE_PX,
  };
}

/* ======================== SIMPLIFIED 2D VECTOR SCULPTURE ICONS (1-TO-1 WITH 3D EXHIBITS) ======================== */
function SculptureVector2D({
  type,
  accent,
  restored,
}: {
  type: FallbackSculptureType;
  accent: string;
  restored: boolean;
}) {
  const glow = restored ? accent : '#679eb8';
  switch (type) {
    case 'jwstMirror':
      return (
        <svg viewBox="0 0 64 64" className="sculpt-svg is-spin-slow" aria-hidden="true">
          <g fill="#f5c94c" stroke="#182032" strokeWidth="1.2">
            {[
              [32, 16], [22, 22], [42, 22], [17, 32], [27, 32], [37, 32], [47, 32],
              [22, 42], [42, 42], [32, 48],
            ].map(([cx, cy], i) => (
              <polygon
                key={i}
                points={`${cx},${cy - 5} ${cx + 4.4},${cy - 2.5} ${cx + 4.4},${cy + 2.5} ${cx},${cy + 5} ${cx - 4.4},${cy + 2.5} ${cx - 4.4},${cy - 2.5}`}
              />
            ))}
          </g>
          <circle cx="32" cy="32" r="4.5" fill="#0f172a" stroke="#ffd966" strokeWidth="1.5" />
        </svg>
      );
    case 'dnaHelix':
      return (
        <svg viewBox="0 0 64 64" className="sculpt-svg is-float" aria-hidden="true">
          <path d="M20 8 C44 18, 20 30, 44 42 C32 48, 22 52, 20 56" fill="none" stroke="#eab664" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M44 8 C20 18, 44 30, 20 42 C32 48, 42 52, 44 56" fill="none" stroke="#67e8ed" strokeWidth="3.2" strokeLinecap="round" />
          {[16, 26, 36, 46].map((y, i) => (
            <line key={i} x1="23" y1={y} x2="41" y2={y} stroke={i % 2 === 0 ? '#ff931e' : '#f4c95d'} strokeWidth="2.2" strokeLinecap="round" />
          ))}
        </svg>
      );
    case 'iterTokamak':
      return (
        <svg viewBox="0 0 64 64" className="sculpt-svg is-spin-slow" aria-hidden="true">
          <circle cx="32" cy="32" r="22" fill="none" stroke="#dfb86c" strokeWidth="3" strokeDasharray="5 3" />
          <circle cx="32" cy="32" r="15" fill="none" stroke={glow} strokeWidth="6" opacity="0.88" />
          <circle cx="32" cy="32" r="15" fill="none" stroke="#ff9e44" strokeWidth="2" strokeDasharray="10 6" />
          <circle cx="32" cy="32" r="6" fill="#243147" stroke="#e0bc75" strokeWidth="1.8" />
        </svg>
      );
    case 'mofLattice':
      return (
        <svg viewBox="0 0 64 64" className="sculpt-svg is-float" aria-hidden="true">
          <g stroke="#d6b26e" strokeWidth="1.8">
            <rect x="16" y="16" width="32" height="32" fill="none" />
            <line x1="16" y1="32" x2="48" y2="32" />
            <line x1="32" y1="16" x2="32" y2="48" />
            <line x1="16" y1="16" x2="48" y2="48" opacity="0.5" />
          </g>
          {[
            [16, 16], [32, 16], [48, 16],
            [16, 32], [32, 32], [48, 32],
            [16, 48], [32, 48], [48, 48],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={i === 4 ? 5 : 3.4} fill={glow} />
          ))}
        </svg>
      );
    case 'mrnaCapsule':
      return (
        <svg viewBox="0 0 64 64" className="sculpt-svg is-float" aria-hidden="true">
          <circle cx="32" cy="32" r="18" fill={glow} fillOpacity="0.24" stroke={glow} strokeWidth="2.5" />
          <path d="M22 36 C25 22, 31 42, 35 26 C38 18, 42 36, 44 28" fill="none" stroke="#ffd56b" strokeWidth="2.8" strokeLinecap="round" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <circle
              key={deg}
              cx={32 + Math.cos((deg * Math.PI) / 180) * 23}
              cy={32 + Math.sin((deg * Math.PI) / 180) * 23}
              r="3"
              fill="#f4c95d"
            />
          ))}
        </svg>
      );
    case 'oceanVortex':
      return (
        <svg viewBox="0 0 64 64" className="sculpt-svg is-spin-slow" aria-hidden="true">
          <path d="M32 10 A22 22 0 1 1 12 38" fill="none" stroke="#46e3b7" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M32 18 A14 14 0 1 1 19 36" fill="none" stroke="#67e8ed" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="32" cy="32" r="6" fill="#d4a373" stroke="#e0bc75" strokeWidth="1.6" />
        </svg>
      );
    case 'lisaTriangle':
      return (
        <svg viewBox="0 0 64 64" className="sculpt-svg is-float" aria-hidden="true">
          <polygon points="32,12 12,48 52,48" fill="none" stroke="#ff5263" strokeWidth="2.2" />
          <circle cx="32" cy="36" r="7" fill="none" stroke={glow} strokeWidth="1.6" strokeDasharray="3 3" />
          <circle cx="32" cy="12" r="4.5" fill={glow} />
          <circle cx="12" cy="48" r="4.5" fill={glow} />
          <circle cx="52" cy="48" r="4.5" fill={glow} />
        </svg>
      );
    case 'basaltMineral':
      return (
        <svg viewBox="0 0 64 64" className="sculpt-svg is-float" aria-hidden="true">
          <rect x="14" y="28" width="10" height="24" rx="2" fill="#3a4c63" stroke={glow} strokeWidth="1.5" />
          <rect x="27" y="16" width="10" height="36" rx="2" fill="#4f647d" stroke="#ffffff" strokeWidth="1.5" />
          <rect x="40" y="24" width="10" height="28" rx="2" fill="#3a4c63" stroke={glow} strokeWidth="1.5" />
          <polygon points="32,8 37,16 27,16" fill="#e8f9ff" />
        </svg>
      );
    case 'neuromorphicChip':
      return (
        <svg viewBox="0 0 64 64" className="sculpt-svg is-float" aria-hidden="true">
          <rect x="16" y="16" width="32" height="32" rx="6" fill="#2b2747" stroke={glow} strokeWidth="2.4" />
          <circle cx="32" cy="32" r="8" fill="none" stroke="#67e8ed" strokeWidth="2.2" />
          <circle cx="32" cy="32" r="3" fill="#e0bc75" />
          {[22, 32, 42].map((p) => (
            <g key={p} stroke="#e0bc75" strokeWidth="2">
              <line x1={p} y1="10" x2={p} y2="16" />
              <line x1={p} y1="48" x2={p} y2="54" />
              <line x1="10" y1={p} x2="16" y2={p} />
              <line x1="48" y1={p} x2="54" y2={p} />
            </g>
          ))}
        </svg>
      );
    case 'arthaVisor':
      return (
        <svg viewBox="0 0 64 64" className="sculpt-svg is-float" aria-hidden="true">
          <path d="M12 28 Q32 16 52 28" fill="none" stroke="#e89b48" strokeWidth="4.2" strokeLinecap="round" />
          <circle cx="32" cy="22" r="4" fill="#67e8ed" />
          <path d="M18 40 Q32 32 46 40" fill="none" stroke="#67e8ed" strokeWidth="2" strokeDasharray="3 3" />
          <path d="M14 48 Q32 38 50 48" fill="none" stroke="#67e8ed" strokeWidth="1.6" opacity="0.65" />
        </svg>
      );
    case 'petaseEnzyme':
      return (
        <svg viewBox="0 0 64 64" className="sculpt-svg is-spin-slow" aria-hidden="true">
          <path d="M18 32 C18 14, 46 14, 46 32 C46 50, 18 50, 18 32 Z" fill="none" stroke="#ed9d47" strokeWidth="3.5" />
          <circle cx="32" cy="32" r="6" fill="#67e8ed" />
          <circle cx="14" cy="20" r="3" fill="#a8ecff" />
          <circle cx="50" cy="44" r="3" fill="#a8ecff" />
        </svg>
      );
    case 'barcodePrism':
    default:
      return (
        <svg viewBox="0 0 64 64" className="sculpt-svg is-float" aria-hidden="true">
          <polygon points="32,10 52,48 12,48" fill="#dff2ff" fillOpacity="0.22" stroke="#b48bff" strokeWidth="2.2" />
          {['#038141', '#85bb2f', '#fecb02', '#ee8100', '#e63e11'].map((hex, i) => (
            <rect key={hex} x={20 + i * 5.2} y={28 + Math.abs(i - 2) * 2} width="3.5" height={16 - Math.abs(i - 2) * 2} fill={hex} rx="1" />
          ))}
        </svg>
      );
  }
}

export function InteractiveMuseum2D({ onSwitchToList }: { onSwitchToList: () => void }) {
  const {
    lang,
    activeWing,
    setActiveWing,
    activeExhibitId,
    setActiveExhibit,
    pendingFocusExhibitId,
    clearPendingFocusExhibit,
    requestFocusExhibit,
    stepExhibit,
    restoredIds,
    eraFilter,
    setEraFilter,
    tourActive,
    setTourActive,
    reducedMotion,
    announce,
  } = useMuseumStore();

  const t = COPY[lang];
  const allRestored = restoredIds.length >= TOTAL_FUTURE_MEMORIES;

  const viewportRef = useRef<HTMLDivElement>(null);
  const [cam, setCam] = useState<{ x: number; y: number; zoom: number }>({
    x: WORLD_CENTER,
    y: WORLD_CENTER,
    zoom: 0.72,
  });
  const [isDragging, setIsDragging] = useState(false);
  const [tourCaption, setTourCaption] = useState<string | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; camX: number; camY: number; moved: boolean } | null>(null);

  // Sync camera smoothly when activeWing changes
  useEffect(() => {
    if (pendingFocusExhibitId || tourActive) return;
    const target = WING_TARGETS_2D[activeWing];
    const px = worldToPx(target.x, target.z);
    setCam({ x: px.x, y: px.y, zoom: target.zoom });
  }, [activeWing, pendingFocusExhibitId, tourActive]);

  // Smooth fly-to exhibit (mirrors 3D CameraRig zoom-to-artifact)
  useEffect(() => {
    if (!pendingFocusExhibitId) return;
    const ex = EXHIBITS.find((e) => e.id === pendingFocusExhibitId);
    if (!ex) return;
    const px = worldToPx(ex.spatial.position[0], ex.spatial.position[2]);
    setCam({ x: px.x, y: px.y, zoom: 1.55 });
    setActiveExhibit(ex.id);
    clearPendingFocusExhibit();
  }, [pendingFocusExhibitId, setActiveExhibit, clearPendingFocusExhibit]);

  // Guided Tour 60s in 2D (exact same 6 chapters as 3D GuidedTourCurve!)
  useEffect(() => {
    if (!tourActive) {
      setTourCaption(null);
      return;
    }

    let idx = 0;
    const jumpToChapter = (chapterIndex: number) => {
      const ch = TOUR_CHAPTERS[chapterIndex % TOUR_CHAPTERS.length];
      const cap = lang === 'fr' ? ch.captionFr : ch.captionAr;
      setTourCaption(cap);
      announce(cap);
      if (ch.exhibitId) {
        const ex = EXHIBITS.find((e) => e.id === ch.exhibitId);
        if (ex) {
          const px = worldToPx(ex.spatial.position[0], ex.spatial.position[2]);
          setCam({ x: px.x, y: px.y, zoom: 1.48 });
          setActiveExhibit(ex.id);
        }
      }
    };

    jumpToChapter(0);
    const timer = window.setInterval(() => {
      idx = (idx + 1) % TOUR_CHAPTERS.length;
      jumpToChapter(idx);
    }, 9500);

    return () => window.clearInterval(timer);
  }, [tourActive, lang, announce, setActiveExhibit]);

  // Keyboard shortcuts (ArrowLeft / ArrowRight / Escape — identical to 3D NavigationHUD)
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

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, aside, nav')) return;
    if (tourActive) setTourActive(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      camX: cam.x,
      camY: cam.y,
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 5) dragRef.current.moved = true;
    const nextX = Math.max(180, Math.min(WORLD_SIZE - 180, dragRef.current.camX - dx / cam.zoom));
    const nextY = Math.max(180, Math.min(WORLD_SIZE - 180, dragRef.current.camY - dy / cam.zoom));
    setCam((prev) => ({ ...prev, x: nextX, y: nextY }));
  };

  const handlePointerUp = () => {
    dragRef.current = null;
    setIsDragging(false);
  };

  const handleCycleChronoscope = () => {
    const next = NEXT_FILTER[eraFilter];
    setEraFilter(next);
    spatialAudio.playRestoreChime();
  };

  const adjustZoom = (delta: number) => {
    setCam((prev) => ({
      ...prev,
      zoom: Math.max(0.45, Math.min(2.1, Number((prev.zoom + delta).toFixed(2)))),
    }));
  };

  // Precompute architectural column dots around rotunda (r=14.2m)
  const rotundaColumns = useMemo(() => {
    const cols: { x: number; y: number }[] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const nearCardinal = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2, Math.PI * 2].some(
        (c) => Math.abs(a - c) < 0.18
      );
      if (nearCardinal) continue;
      cols.push({
        x: WORLD_CENTER + Math.cos(a) * 14.2 * SCALE_PX,
        y: WORLD_CENTER + Math.sin(a) * 14.2 * SCALE_PX,
      });
    }
    return cols;
  }, []);

  const pastLit = eraFilter === 'all' || eraFilter === 'past';
  const futureLit = eraFilter === 'all' || eraFilter === 'future';

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className={`spatial-2d-shell ${allRestored ? 'is-dawn' : ''}`}
    >
      {/* Top Floating Controls: Zoom & Switch to Accessible RGAA List */}
      <div className="spatial-2d-top-tools">
        <button
          type="button"
          className="hud-chip"
          onClick={() => adjustZoom(0.25)}
          aria-label="Zoom +"
        >
          ＋
        </button>
        <button
          type="button"
          className="hud-chip"
          onClick={() => adjustZoom(-0.25)}
          aria-label="Zoom -"
        >
          －
        </button>
        <button type="button" className="hud-chip" onClick={onSwitchToList}>
          ☰ {t.listView}
        </button>
      </div>

      {/* Live Guided Tour Narrative Subtitle Banner */}
      {tourCaption && (
        <div className="spatial-2d-tour-banner" role="status">
          <span className="brand-dot" aria-hidden="true" />
          <span>{tourCaption}</span>
        </div>
      )}

      {/* Subtle Panning Hint when idle */}
      {!activeExhibitId && !tourActive && (
        <div className="spatial-2d-hint" aria-hidden="true">
          {t.panHint}
        </div>
      )}

      {/* ======================== FULLSCREEN PAN/ZOOM 2D ROTUNDA WORLD ======================== */}
      <div
        ref={viewportRef}
        className={`spatial-2d-viewport ${isDragging ? 'is-dragging' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div
          className={`spatial-2d-world ${isDragging || reducedMotion ? 'no-transition' : ''}`}
          style={{
            width: `${WORLD_SIZE}px`,
            height: `${WORLD_SIZE}px`,
            transform: `translate3d(calc(50vw - ${cam.x * cam.zoom}px), calc(46vh - ${cam.y * cam.zoom}px), 0) scale(${cam.zoom})`,
          }}
        >
          {/* Architectural SVG Floorplan + Coffered Dome Rib Overlay + 4 Cardinal Wings */}
          <svg
            viewBox={`0 0 ${WORLD_SIZE} ${WORLD_SIZE}`}
            width={WORLD_SIZE}
            height={WORLD_SIZE}
            className="spatial-2d-svg"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="floorGrad2D" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={allRestored ? '#465d7a' : '#1e2b45'} />
                <stop offset="52%" stopColor={allRestored ? '#2a3d59' : '#141e33'} />
                <stop offset="100%" stopColor="#090f1d" />
              </radialGradient>
              <radialGradient id="oculusGlow2D" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={allRestored ? '#fff1c2' : '#7ad6ff'} stopOpacity="0.34" />
                <stop offset="55%" stopColor="#e0bc75" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Grand Circular Museum Floor */}
            <circle
              cx={WORLD_CENTER}
              cy={WORLD_CENTER}
              r={26.5 * SCALE_PX}
              fill="url(#floorGrad2D)"
              stroke="rgba(224, 188, 117, 0.35)"
              strokeWidth="3"
            />

            {/* 4 Outer 2046 Horizon Terraces */}
            {/* North: Vie & Santé (-Z) */}
            <rect x={WORLD_CENTER - 165} y={WORLD_CENTER - 24 * SCALE_PX} width="330" height="260" rx="22" fill="rgba(20, 32, 54, 0.85)" stroke="#e5a95c" strokeOpacity="0.45" strokeWidth="2" />
            {/* East: Terre & Climat (+X) */}
            <rect x={WORLD_CENTER + 14 * SCALE_PX} y={WORLD_CENTER - 165} width="260" height="330" rx="22" fill="rgba(20, 32, 54, 0.85)" stroke="#46d3a7" strokeOpacity="0.45" strokeWidth="2" />
            {/* South: Espace & Énergie (+Z) */}
            <rect x={WORLD_CENTER - 165} y={WORLD_CENTER + 14 * SCALE_PX} width="330" height="260" rx="22" fill="rgba(20, 32, 54, 0.85)" stroke="#63b8ff" strokeOpacity="0.45" strokeWidth="2" />
            {/* West: Communs & IA (-X) */}
            <rect x={WORLD_CENTER - 24 * SCALE_PX} y={WORLD_CENTER - 165} width="260" height="330" rx="22" fill="rgba(20, 32, 54, 0.85)" stroke="#b48bff" strokeOpacity="0.45" strokeWidth="2" />

            {/* Luminous Compass Light Channels from Center to all 4 Wings */}
            <line x1={WORLD_CENTER} y1={WORLD_CENTER} x2={WORLD_CENTER} y2={WORLD_CENTER - 22 * SCALE_PX} stroke="#e5a95c" strokeWidth="3" strokeOpacity="0.55" />
            <line x1={WORLD_CENTER} y1={WORLD_CENTER} x2={WORLD_CENTER + 22 * SCALE_PX} y2={WORLD_CENTER} stroke="#46d3a7" strokeWidth="3" strokeOpacity="0.55" />
            <line x1={WORLD_CENTER} y1={WORLD_CENTER} x2={WORLD_CENTER} y2={WORLD_CENTER + 22 * SCALE_PX} stroke="#63b8ff" strokeWidth="3" strokeOpacity="0.55" />
            <line x1={WORLD_CENTER} y1={WORLD_CENTER} x2={WORLD_CENTER - 22 * SCALE_PX} y2={WORLD_CENTER} stroke="#b48bff" strokeWidth="3" strokeOpacity="0.55" />

            {/* Concentric Brass Timeline Rings & Coffered Dome Projection */}
            {[4.0, 9.2, 14.2, 22.0].map((r, i) => (
              <circle
                key={r}
                cx={WORLD_CENTER}
                cy={WORLD_CENTER}
                r={r * SCALE_PX}
                fill="none"
                stroke={i === 2 ? '#e0bc75' : 'rgba(224, 188, 117, 0.34)'}
                strokeWidth={i === 2 ? '3.5' : '1.6'}
                strokeDasharray={i === 3 ? '8 8' : undefined}
              />
            ))}

            {/* 24 Architectural Dome Meridian Ribs Overhead */}
            {Array.from({ length: 24 }, (_, i) => {
              const a = (i / 24) * Math.PI * 2;
              const rIn = 4.2 * SCALE_PX;
              const rOut = 14.2 * SCALE_PX;
              return (
                <line
                  key={i}
                  x1={WORLD_CENTER + Math.cos(a) * rIn}
                  y1={WORLD_CENTER + Math.sin(a) * rIn}
                  x2={WORLD_CENTER + Math.cos(a) * rOut}
                  y2={WORLD_CENTER + Math.sin(a) * rOut}
                  stroke={i % 2 === 0 ? 'rgba(224, 188, 117, 0.24)' : 'rgba(122, 214, 255, 0.14)'}
                  strokeWidth="1.5"
                />
              );
            })}

            {/* 20 Fluted Rotunda Perimeter Columns */}
            {rotundaColumns.map((c, i) => (
              <circle
                key={i}
                cx={c.x}
                cy={c.y}
                r="8"
                fill="#e6dfd3"
                stroke="#e0bc75"
                strokeWidth="2"
              />
            ))}

            {/* Volumetric Oculus Light Halo at Rotunda Center */}
            <circle cx={WORLD_CENTER} cy={WORLD_CENTER} r={10.5 * SCALE_PX} fill="url(#oculusGlow2D)" />
          </svg>

          {/* Wing Architectural Titles */}
          <div className="wing-floor-label" style={{ left: WORLD_CENTER, top: WORLD_CENTER - 25.2 * SCALE_PX, color: '#e5a95c' }}>
            {WINGS[0].shortName[lang]}
          </div>
          <div className="wing-floor-label" style={{ left: WORLD_CENTER + 25.4 * SCALE_PX, top: WORLD_CENTER, color: '#46d3a7' }}>
            {WINGS[1].shortName[lang]}
          </div>
          <div className="wing-floor-label" style={{ left: WORLD_CENTER, top: WORLD_CENTER + 25.2 * SCALE_PX, color: '#63b8ff' }}>
            {WINGS[2].shortName[lang]}
          </div>
          <div className="wing-floor-label" style={{ left: WORLD_CENTER - 25.4 * SCALE_PX, top: WORLD_CENTER, color: '#b48bff' }}>
            {WINGS[3].shortName[lang]}
          </div>

          {/* Interactive Central Chronoscope Astrolabe (Same Click-to-Cycle Era as 3D) */}
          <button
            type="button"
            className="chronoscope-2d-btn"
            style={{ left: WORLD_CENTER, top: WORLD_CENTER }}
            onClick={handleCycleChronoscope}
            aria-label={t.chronoscopeTip}
            title={t.chronoscopeTip}
          >
            <span className={`chrono-ring chrono-ring-brass ${pastLit ? 'is-lit' : ''}`} />
            <span className={`chrono-ring chrono-ring-cyan ${futureLit ? 'is-lit' : ''}`} />
            <span className="chrono-era-pill">
              {eraFilter === 'all' ? t.eraAll : eraFilter === 'past' ? t.eraPast : t.eraFuture}
            </span>
          </button>

          {/* All 12 Spatial Exhibit Pedestals (Simplified 2D Vector Sculpture + Magical Floating Artwork Portal) */}
          {EXHIBITS.map((ex: Exhibit) => {
            const pos = worldToPx(ex.spatial.position[0], ex.spatial.position[2]);
            const isFuture = ex.era === 'future';
            const isRestored = !isFuture || restoredIds.includes(ex.id);
            const isSelected = activeExhibitId === ex.id;
            const dimmed =
              (eraFilter === 'past' && isFuture) || (eraFilter === 'future' && !isFuture);

            return (
              <button
                key={ex.id}
                type="button"
                className={`exhibit-node-2d ${isFuture ? 'is-future' : 'is-past'} ${
                  isRestored ? 'is-restored' : 'is-fading'
                } ${isSelected ? 'is-selected' : ''} ${dimmed ? 'is-dimmed' : ''} ${
                  ex.id === 'jwst-telescope' ? 'is-jwst-center' : ''
                }`}
                style={{
                  left: pos.x,
                  top: pos.y,
                  ['--node-accent' as string]: isFuture
                    ? isRestored
                      ? '#67e8ed'
                      : '#5c8fa8'
                    : ex.spatial.accentHex,
                }}
                onClick={() => requestFocusExhibit(ex.id)}
                aria-label={`${ex.title[lang]} (${ex.yearLabel})`}
              >
                {/* Floating Curved Glowing Artwork Portal Behind Sculpture */}
                <span className="node-portal-frame">
                  <img src={ex.imagePath} alt="" loading="lazy" />
                  <span className="node-portal-aura" aria-hidden="true" />
                </span>

                {/* Simplified Animated 2D Vector Sculpture Pedestal */}
                <span className="node-sculpture-pedestal">
                  <SculptureVector2D
                    type={ex.asset.fallbackType}
                    accent={ex.spatial.accentHex}
                    restored={isRestored}
                  />
                </span>

                <span className="node-label-pill">
                  <strong>{ex.yearLabel}</strong>
                  <span>{ex.title[lang].split(':')[0].slice(0, 26)}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Exact Same Exhibit Detail & Audio Drawer as 3D */}
      <ExhibitDrawer />

      {/* Exact Same Bottom Navigation HUD as 3D (Room Picker + Tour 60s + Prev/Next) */}
      <nav
        className="hud-bottom-bar"
        aria-label={lang === 'fr' ? 'Navigation de la Rotonde 2D' : 'التنقل داخل القبة 2D'}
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

        <div className="hud-group" role="group" aria-label={lang === 'fr' ? 'Parcourir les œuvres' : 'التنقل بين المعروضات'}>
          <button
            type="button"
            className={`hud-chip ${tourActive ? 'is-active' : ''}`}
            aria-pressed={tourActive}
            onClick={() => setTourActive(!tourActive)}
          >
            {tourActive ? t.tourStop : t.tourStart}
          </button>
          <button type="button" className="hud-chip" onClick={() => stepExhibit(-1)} aria-label={t.prev}>
            ‹ {t.prev}
          </button>
          <button type="button" className="hud-chip" onClick={() => stepExhibit(1)} aria-label={t.next}>
            {t.next} ›
          </button>
        </div>
      </nav>
    </main>
  );
}
