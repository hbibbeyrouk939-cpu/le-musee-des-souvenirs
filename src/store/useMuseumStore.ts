import { create } from 'zustand';
import { EXHIBITS, FUTURE_EXHIBITS, WingId } from '../data/exhibits';

export type MuseumMode = '3d' | '2d';
export type MuseumLang = 'fr' | 'ar';
export type EraFilter = 'all' | 'past' | 'future';
export type QualityTier = 'ultra' | 'balanced' | 'eco2d';
export type StepDirection = 'forward' | 'turnLeft' | 'turnRight';

const STORAGE_KEY = 'musee_souvenirs_2046_restored';

function loadRestoredIds(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const validIds = new Set(FUTURE_EXHIBITS.map((e) => e.id));
    return parsed.filter((id): id is string => typeof id === 'string' && validIds.has(id));
  } catch {
    return [];
  }
}

function saveRestoredIds(ids: string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota or sandbox restrictions gracefully
  }
}

function detectMobileDevice(): boolean {
  try {
    return window.innerWidth < 960 || window.matchMedia('(pointer: coarse)').matches;
  } catch {
    return false;
  }
}

function detectReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export interface MuseumState {
  mode: MuseumMode;
  isMobileDevice: boolean;
  lang: MuseumLang;
  entered: boolean;
  activeExhibitId: string | null;
  focusedExhibitId: string | null;
  pendingFocusExhibitId: string | null;
  pendingFocusOpenDrawer: boolean;
  activeWing: WingId | 'rotunda';
  wingFocusSeq: number;
  pendingTeleport: { target: [number, number, number]; seq: number } | null;
  pendingStep: { direction: StepDirection; seq: number } | null;
  restoredIds: string[];
  eraFilter: EraFilter;
  pioneersOnly: boolean;
  tourActive: boolean;
  audioEnabled: boolean;
  reducedMotion: boolean;
  qualityTier: QualityTier;
  liveAnnouncement: string;

  setMode: (mode: MuseumMode) => void;
  setIsMobileDevice: (isMobile: boolean) => void;
  toggleMode: () => void;
  setLang: (lang: MuseumLang) => void;
  toggleLang: () => void;
  enterMuseum: (options?: { startTour?: boolean; enableAudio?: boolean; force2D?: boolean }) => void;
  setActiveExhibit: (id: string | null) => void;
  requestFocusExhibit: (id: string, openDrawer?: boolean) => void;
  clearPendingFocusExhibit: () => void;
  stepExhibit: (delta: 1 | -1, openDrawer?: boolean) => void;
  setActiveWing: (wing: WingId | 'rotunda') => void;
  requestTeleport: (target: [number, number, number]) => void;
  triggerStep: (direction: StepDirection) => void;
  restoreMemory: (id: string) => void;
  resetMemories: () => void;
  setEraFilter: (filter: EraFilter) => void;
  togglePioneersOnly: () => void;
  setTourActive: (active: boolean) => void;
  setAudioEnabled: (enabled: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
  setQualityTier: (tier: QualityTier) => void;
  announce: (msg: string) => void;
}

const INITIAL_MOBILE = typeof window !== 'undefined' ? detectMobileDevice() : false;

export const useMuseumStore = create<MuseumState>((set, get) => ({
  isMobileDevice: INITIAL_MOBILE,
  mode: '3d',
  lang: 'fr',
  entered: false,
  activeExhibitId: null,
  focusedExhibitId: null,
  pendingFocusExhibitId: null,
  pendingFocusOpenDrawer: true,
  activeWing: 'rotunda',
  wingFocusSeq: 0,
  pendingTeleport: null,
  pendingStep: null,
  restoredIds: typeof window !== 'undefined' ? loadRestoredIds() : [],
  eraFilter: 'all',
  pioneersOnly: false,
  tourActive: false,
  audioEnabled: false,
  reducedMotion: typeof window !== 'undefined' ? detectReducedMotion() : false,
  qualityTier: INITIAL_MOBILE ? 'balanced' : 'ultra',
  liveAnnouncement: '',

  setIsMobileDevice: (isMobileDevice) =>
    set((s) => ({
      isMobileDevice,
      qualityTier: isMobileDevice && s.qualityTier === 'ultra' ? 'balanced' : s.qualityTier,
    })),

  setMode: (mode) => {
    const lang = get().lang;
    const msg =
      mode === '2d'
        ? lang === 'fr'
          ? 'Mode Archive 2D Accessibilité activé.'
          : 'تم تفعيل وضع الأرشيف 2D للوصول.'
        : lang === 'fr'
          ? 'Mode Coupole 3D activé.'
          : 'تم تفعيل وضع القبة ثلاثية الأبعاد.';
    set({ mode, tourActive: false, liveAnnouncement: msg });
  },

  toggleMode: () => {
    const next: MuseumMode = get().mode === '3d' ? '2d' : '3d';
    get().setMode(next);
  },

  setLang: (lang) => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    }
    set({
      lang,
      liveAnnouncement: lang === 'fr' ? 'Langue changée en français.' : 'تم تغيير اللغة إلى العربية.',
    });
  },

  toggleLang: () => {
    get().setLang(get().lang === 'fr' ? 'ar' : 'fr');
  },

  enterMuseum: (options = {}) => {
    const { startTour = false, enableAudio = false, force2D = false } = options;
    const isMobile = get().isMobileDevice;
    const nextMode: MuseumMode = force2D && !isMobile ? '2d' : '3d';
    set({
      entered: true,
      mode: nextMode,
      qualityTier: isMobile ? 'balanced' : get().qualityTier,
      tourActive: startTour,
      audioEnabled: enableAudio,
      liveAnnouncement:
        get().lang === 'fr'
          ? 'Bienvenue dans le Musée des Souvenirs Retrouvés 2006–2046.'
          : 'مرحباً بك في متحف الذاكرة المستعادة 2006–2046.',
    });
  },

  setActiveExhibit: (id) =>
    set((s) => ({
      activeExhibitId: id,
      focusedExhibitId: id ?? s.focusedExhibitId,
    })),

  requestFocusExhibit: (id, openDrawer = true) => {
    const exhibit = EXHIBITS.find((e) => e.id === id);
    if (!exhibit) return;
    set((s) => ({
      focusedExhibitId: id,
      pendingFocusExhibitId: id,
      pendingFocusOpenDrawer: openDrawer,
      activeExhibitId: openDrawer ? s.activeExhibitId : null,
      activeWing: exhibit.wing,
      tourActive: false,
    }));
  },

  clearPendingFocusExhibit: () => set({ pendingFocusExhibitId: null }),

  stepExhibit: (delta, openDrawer) => {
    const state = get();
    const shouldOpen = openDrawer ?? !state.isMobileDevice;
    const currentId = state.activeExhibitId ?? state.focusedExhibitId ?? state.pendingFocusExhibitId;
    const currentIndex = currentId ? EXHIBITS.findIndex((e) => e.id === currentId) : -1;
    const nextIndex =
      currentIndex === -1
        ? delta > 0
          ? 0
          : EXHIBITS.length - 1
        : (currentIndex + delta + EXHIBITS.length) % EXHIBITS.length;
    get().requestFocusExhibit(EXHIBITS[nextIndex].id, shouldOpen);
  },

  setActiveWing: (wing) =>
    set((s) => ({
      activeWing: wing,
      activeExhibitId: null,
      focusedExhibitId: wing === 'rotunda' ? null : s.focusedExhibitId,
      pendingFocusExhibitId: null,
      wingFocusSeq: s.wingFocusSeq + 1,
      tourActive: false,
    })),

  requestTeleport: (target) =>
    set((s) => ({
      pendingTeleport: { target, seq: (s.pendingTeleport?.seq ?? 0) + 1 },
      activeExhibitId: null,
      pendingFocusExhibitId: null,
      tourActive: false,
    })),

  triggerStep: (direction) =>
    set((s) => ({
      pendingStep: { direction, seq: (s.pendingStep?.seq ?? 0) + 1 },
      tourActive: false,
    })),

  restoreMemory: (id) => {
    const current = get().restoredIds;
    if (current.includes(id)) return;
    const next = [...current, id];
    saveRestoredIds(next);
    const total = FUTURE_EXHIBITS.length;
    const lang = get().lang;
    const msg =
      next.length === total
        ? lang === 'fr'
          ? `Toutes les mémoires de 2046 sont restaurées (${next.length}/${total}). La coupole s'illumine !`
          : `تمت استعادة جميع ذكريات 2046 (${next.length}/${total}). إضاءة القبة تكتمل الآن!`
        : lang === 'fr'
          ? `Souvenir stabilisé (${next.length}/${total}).`
          : `تم تثبيت الذكرى في الأرشيف (${next.length}/${total}).`;
    set({ restoredIds: next, liveAnnouncement: msg });
  },

  resetMemories: () => {
    saveRestoredIds([]);
    set({
      restoredIds: [],
      liveAnnouncement:
        get().lang === 'fr' ? 'Archive des souvenirs réinitialisée.' : 'تمت إعادة ضبط أرشيف الذكريات.',
    });
  },

  setEraFilter: (eraFilter) => set({ eraFilter }),

  togglePioneersOnly: () => set((s) => ({ pioneersOnly: !s.pioneersOnly })),

  setTourActive: (tourActive) => set({ tourActive }),

  setAudioEnabled: (audioEnabled) => set({ audioEnabled }),

  setReducedMotion: (reducedMotion) => set({ reducedMotion }),

  setQualityTier: (qualityTier) =>
    set({
      qualityTier,
      mode: qualityTier === 'eco2d' ? '2d' : '3d',
    }),

  announce: (liveAnnouncement) => set({ liveAnnouncement }),
}));
