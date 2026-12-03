import { EXHIBITS } from '../data/exhibits';
import { EraFilter, useMuseumStore } from '../store/useMuseumStore';

const MAP_SCALE = 2.6;
const MAP_CENTER = 64;

export function MiniMapPOI() {
  const {
    lang,
    activeExhibitId,
    requestFocusExhibit,
    restoredIds,
    eraFilter,
    setEraFilter,
  } = useMuseumStore();

  const eras: { id: EraFilter; fr: string; ar: string }[] = [
    { id: 'all', fr: '2006–2046', ar: 'الكل' },
    { id: 'past', fr: '06–26', ar: 'الماضي' },
    { id: 'future', fr: '26–46', ar: '2046' },
  ];

  return (
    <aside
      className="minimap-widget"
      aria-label={lang === 'fr' ? 'Carte rapide et Chronoscope' : 'خريطة التنقل السريع والكرونوسكوب'}
    >
      <svg viewBox="0 0 128 128" width="116" height="116" role="img" aria-label="Plan de la Rotonde">
        {/* Rotunda rings */}
        <circle cx={MAP_CENTER} cy={MAP_CENTER} r="30" fill="rgba(214,178,110,0.08)" stroke="rgba(214,178,110,0.35)" strokeWidth="1" />
        <circle cx={MAP_CENTER} cy={MAP_CENTER} r="54" fill="none" stroke="rgba(103,232,237,0.22)" strokeDasharray="3 3" strokeWidth="1" />
        {/* 4 Radial Axes */}
        <line x1={MAP_CENTER} y1="10" x2={MAP_CENTER} y2="118" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
        <line x1="10" y1={MAP_CENTER} x2="118" y2={MAP_CENTER} stroke="rgba(255,255,255,0.12)" strokeWidth="1" />

        {/* 12 Clickable POI Nodes */}
        {EXHIBITS.map((ex) => {
          const [wx, , wz] = ex.spatial.position;
          const cx = MAP_CENTER + wx * MAP_SCALE;
          const cy = MAP_CENTER + wz * MAP_SCALE;
          const isFuture = ex.era === 'future';
          const isRestored = restoredIds.includes(ex.id);
          const isSelected = activeExhibitId === ex.id;
          const dimmed = eraFilter !== 'all' && ex.era !== eraFilter;

          const fill = isFuture ? (isRestored ? '#67e8ed' : '#4a6b7d') : '#e0bc75';

          return (
            <g
              key={ex.id}
              style={{ cursor: 'pointer', opacity: dimmed ? 0.25 : 1 }}
              onClick={() => requestFocusExhibit(ex.id)}
            >
              <title>{`${ex.yearLabel} — ${ex.title[lang]}`}</title>
              <circle
                cx={cx}
                cy={cy}
                r={isSelected ? 5.6 : 4.2}
                fill={fill}
                stroke={isSelected ? '#ffffff' : 'rgba(8,11,18,0.85)'}
                strokeWidth={isSelected ? 1.8 : 1}
              />
            </g>
          );
        })}
      </svg>

      {/* Chronoscope Quick Era Pills */}
      <div className="minimap-eras" role="group" aria-label="Chronoscope">
        {eras.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`minimap-pill ${eraFilter === item.id ? 'is-active' : ''}`}
            aria-pressed={eraFilter === item.id}
            onClick={() => setEraFilter(item.id)}
          >
            {lang === 'fr' ? item.fr : item.ar}
          </button>
        ))}
      </div>
    </aside>
  );
}
