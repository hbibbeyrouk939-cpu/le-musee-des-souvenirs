import { FormEvent, useEffect, useRef, useState } from 'react';
import { EXHIBITS, WINGS, WingId } from '../data/exhibits';
import { useMuseumStore } from '../store/useMuseumStore';

export type ActiveExtensionModal = 'none' | 'terminal' | 'pioneers' | 'propose';

interface VisitorProposal {
  id: string;
  title: string;
  year: string;
  wing: WingId;
  impact: string;
}

const PROPOSALS_STORAGE_KEY = 'musee_2046_visitor_proposals';

function loadProposals(): VisitorProposal[] {
  try {
    const raw = window.localStorage.getItem(PROPOSALS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as VisitorProposal[]) : [];
  } catch {
    return [];
  }
}

function saveProposals(items: VisitorProposal[]): void {
  try {
    window.localStorage.setItem(PROPOSALS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage restriction
  }
}

export interface ExtensionPortsProps {
  activeModal: ActiveExtensionModal;
  onClose: () => void;
  onOpenTerminal: () => void;
}

export function ExtensionPorts({ activeModal, onClose, onOpenTerminal }: ExtensionPortsProps) {
  const { lang, requestFocusExhibit, setMode, announce } = useMuseumStore();

  // Hidden keyboard sequence detector: typing "2046" anywhere opens Terminal de l'IA Obscure
  const keyBufferRef = useRef('');
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape' && activeModal !== 'none') {
        onClose();
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        keyBufferRef.current = (keyBufferRef.current + e.key).slice(-4);
        if (keyBufferRef.current === '2046') {
          keyBufferRef.current = '';
          onOpenTerminal();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeModal, onClose, onOpenTerminal]);

  /* ---------------- 1. Terminal de l'IA Obscure (2046) ---------------- */
  const [termInput, setTermInput] = useState('');
  const [termLog, setTermLog] = useState<string[]>([
    '> [IA_OBSCURE_2026 -> 2046] Connexion mémorielle détectée...',
    '> Tapez "help", "2046", "pionnieres" ou "rgesn" pour interroger l’archive.',
  ]);

  const handleTerminalSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cmd = termInput.trim().toLowerCase();
    if (!cmd) return;
    let reply = '> Signal brouillé... Essayez "help", "2046", "pionnieres" ou "rgesn".';
    if (cmd === 'help') {
      reply = '> Commandes : 2046 | pionnieres | rgesn | eco | clear';
    } else if (cmd === '2046') {
      reply =
        '> Mémoire 2046 : 6 jalons scientifiques (mRNA, MOFs, IA Neuromorphique, LISA, ITER, CarbFix) prêts à être stabilisés.';
    } else if (cmd === 'pionnieres') {
      reply =
        '> Pionnières indexées : Emmanuelle Charpentier, Jennifer Doudna, Gabrielle de Puységur, Nancy Grace Roman.';
    } else if (cmd === 'rgesn') {
      reply = '> RGESN 2024 : Mode Sobre 2D < 100 KB, WebGL démontable à la volée, actifs 100% libres.';
    } else if (cmd === 'eco') {
      setMode('2d');
      reply = '> Bascule vers Mode Sobre 2D / Accessibilité effectuée.';
    } else if (cmd === 'clear') {
      setTermLog(['> Console réinitialisée.']);
      setTermInput('');
      return;
    }
    setTermLog((prev) => [...prev, `$ ${termInput}`, reply]);
    setTermInput('');
  };

  /* ---------------- 2. Proposer une Réussite 2046 ---------------- */
  const [proposals, setProposals] = useState<VisitorProposal[]>(() =>
    typeof window !== 'undefined' ? loadProposals() : []
  );
  const [propTitle, setPropTitle] = useState('');
  const [propYear, setPropYear] = useState('2036');
  const [propWing, setPropWing] = useState<WingId>('terre-climat');
  const [propImpact, setPropImpact] = useState('');
  const [formError, setFormError] = useState('');

  const handleProposalSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (propTitle.trim().length < 4 || propImpact.trim().length < 8) {
      setFormError(
        lang === 'fr'
          ? 'Veuillez saisir un titre (≥ 4 caractères) et un impact humain (≥ 8 caractères).'
          : 'يرجى إدخال عنوان (4 أحرف على الأقل) ووصف للأثر الإنساني (8 أحرف على الأقل).'
      );
      return;
    }
    const item: VisitorProposal = {
      id: `prop-${Date.now()}`,
      title: propTitle.trim(),
      year: propYear,
      wing: propWing,
      impact: propImpact.trim(),
    };
    const next = [item, ...proposals];
    setProposals(next);
    saveProposals(next);
    setPropTitle('');
    setPropImpact('');
    setFormError('');
    announce(
      lang === 'fr'
        ? 'Votre réussite 2046 a été ajoutée à l’exposition éphémère locale.'
        : 'تمت إضافة مقترحك لإنجاز 2046 إلى المعرض المؤقت المحلي.'
    );
  };

  if (activeModal === 'none') return null;

  const pioneerExhibits = EXHIBITS.filter((e) => e.isPioneer);

  return (
    <div
      className="dialog-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Extension du musée"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dialog-card">
        {activeModal === 'terminal' && (
          <>
            <div className="dialog-header">
              <div>
                <span className="badge-pill badge-future">Easter Egg · Code 2046</span>
                <h2>Terminal de l&apos;IA Obscure (2046)</h2>
              </div>
              <button type="button" className="btn" onClick={onClose} aria-label="Fermer">
                ✕
              </button>
            </div>
            <div className="terminal-screen" role="log" aria-live="polite">
              {termLog.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
            <form onSubmit={handleTerminalSubmit} style={{ display: 'flex', gap: '0.5rem', marginTop: '0.85rem' }}>
              <label htmlFor="obscure-term-input" className="sr-only">
                Commande terminal
              </label>
              <input
                id="obscure-term-input"
                type="text"
                className="form-input"
                value={termInput}
                onChange={(e) => setTermInput(e.target.value)}
                placeholder="help, 2046, pionnieres, rgesn..."
                autoFocus
              />
              <button type="submit" className="btn btn-primary">
                Exécuter
              </button>
            </form>
          </>
        )}

        {activeModal === 'pioneers' && (
          <>
            <div className="dialog-header">
              <div>
                <span className="badge-pill badge-past">Femmes & Sciences</span>
                <h2>{lang === 'fr' ? 'Parcours Pionnières' : 'مسار رائدات العلوم والتقنية'}</h2>
              </div>
              <button type="button" className="btn" onClick={onClose} aria-label="Fermer">
                ✕
              </button>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.75rem' }}>
              {lang === 'fr'
                ? 'Sélection dédiée mettant en lumière les femmes scientifiques et ingénieures au cœur de nos expositions.'
                : 'مسار مخصص يسلط الضوء على العالمات والمهندسات الرائدات في صميم معروضات المتحف.'}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
              {pioneerExhibits.map((ex) => (
                <div key={ex.id} className="exhibit-card" style={{ padding: '0.9rem 1rem' }}>
                  <div className="card-badges">
                    <span className="badge-pill badge-past">{ex.yearLabel}</span>
                    {ex.pioneerNames?.map((name) => (
                      <span key={name} className="badge-pill badge-future">
                        {name}
                      </span>
                    ))}
                  </div>
                  <h3 style={{ fontSize: '1.05rem', margin: '0.35rem 0' }}>{ex.title[lang]}</h3>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      requestFocusExhibit(ex.id);
                      onClose();
                    }}
                  >
                    {lang === 'fr' ? 'Visiter cette œuvre' : 'الانتقال إلى هذا المعروض'}
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {activeModal === 'propose' && (
          <>
            <div className="dialog-header">
              <div>
                <span className="badge-pill badge-future">Exposition Éphémère</span>
                <h2>
                  {lang === 'fr' ? 'Proposer une Réussite 2046' : 'اقترح إنجازاً لعام 2046'}
                </h2>
              </div>
              <button type="button" className="btn" onClick={onClose} aria-label="Fermer">
                ✕
              </button>
            </div>

            <form onSubmit={handleProposalSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
              <label className="form-label">
                <span>{lang === 'fr' ? 'Titre de l’invention ou réussite' : 'عنوان الابتكار أو الإنجاز'}</span>
                <input
                  type="text"
                  className="form-input"
                  value={propTitle}
                  onChange={(e) => setPropTitle(e.target.value)}
                  required
                />
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                <label className="form-label">
                  <span>{lang === 'fr' ? 'Année (2026–2046)' : 'السنة (2026–2046)'}</span>
                  <input
                    type="number"
                    min={2026}
                    max={2046}
                    className="form-input"
                    value={propYear}
                    onChange={(e) => setPropYear(e.target.value)}
                  />
                </label>

                <label className="form-label">
                  <span>{lang === 'fr' ? 'Aile thématique' : 'الجناح الموضوعاتي'}</span>
                  <select
                    className="form-input"
                    value={propWing}
                    onChange={(e) => setPropWing(e.target.value as WingId)}
                  >
                    {WINGS.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.shortName[lang]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="form-label">
                <span>{lang === 'fr' ? 'Impact humain & scientifique' : 'الأثر الإنساني والعلمي'}</span>
                <textarea
                  rows={3}
                  className="form-input"
                  value={propImpact}
                  onChange={(e) => setPropImpact(e.target.value)}
                  required
                />
              </label>

              {formError && (
                <p role="alert" style={{ color: '#ff8a8a', fontSize: '0.84rem', margin: 0 }}>
                  {formError}
                </p>
              )}

              <button type="submit" className="btn btn-primary">
                {lang === 'fr' ? 'Ajouter à l’exposition éphémère' : 'إضافة إلى المعرض المؤقت'}
              </button>
            </form>

            {proposals.length > 0 && (
              <div style={{ marginTop: '1.15rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '0.85rem' }}>
                <h3 style={{ fontSize: '0.9rem', color: 'var(--accent-brass)', margin: '0 0 0.5rem' }}>
                  {lang === 'fr' ? `Contributions locales (${proposals.length})` : `مساهمات الزوار (${proposals.length})`}
                </h3>
                {proposals.map((p) => (
                  <div key={p.id} className="nuance-box" style={{ marginBottom: '0.5rem' }}>
                    <strong>
                      [{p.year}] {p.title}
                    </strong>
                    <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem' }}>{p.impact}</p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
