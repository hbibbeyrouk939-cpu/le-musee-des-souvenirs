import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { easing } from 'maath';
import * as THREE from 'three';
import { useMuseumStore } from '../store/useMuseumStore';

const TOUR_DURATION_SECONDS = 60;

// Pre-allocated scratch math objects (zero GC churn inside useFrame)
const desiredPos = new THREE.Vector3();
const lookTarget = new THREE.Vector3();
const lookMatrix = new THREE.Matrix4();
const targetQuat = new THREE.Quaternion();
const upVec = new THREE.Vector3(0, 1, 0);

export interface TourChapter {
  t: number;
  exhibitId: string | null;
  captionFr: string;
  captionAr: string;
}

export const TOUR_CHAPTERS: TourChapter[] = [
  {
    t: 0.0,
    exhibitId: 'jwst-telescope',
    captionFr: 'Rotonde 2026 — Sous l’Oculus, le Télescope James Webb contemple l’aube cosmique.',
    captionAr: 'القبة المركزية 2026 — تحت الفتحة السماوية، تلسكوب جيمس ويب يرصد فجر الكون.',
  },
  {
    t: 0.18,
    exhibitId: 'crispr-casgevy',
    captionFr: 'Aile Vie & Santé — CRISPR-Cas9 & Casgevy : une décennie du laboratoire au premier traitement.',
    captionAr: 'جناح الحياة والطب — المقص الجيني CRISPR-Cas9 وأول علاج جيني معتمد Casgevy.',
  },
  {
    t: 0.34,
    exhibitId: 'mrna-cancer-vaccines',
    captionFr: 'Souvenir 2046 — Les vaccins ARNm personnalisés contre le cancer attendent d’être stabilisés.',
    captionAr: 'ذكرى 2046 — اللقاحات الشخصية mRNA ضد السرطان بانتظار تثبيتها قبل تلاشيها.',
  },
  {
    t: 0.52,
    exhibitId: 'mof-water-harvesters',
    captionFr: 'Aile Terre & Climat — Les moissonneurs MOFs extraient l’eau pure de l’air désertique.',
    captionAr: 'جناح الأرض والمناخ — حاصدات MOFs تستخلص المياه العذبة من الهواء الصحراوي الجاف.',
  },
  {
    t: 0.72,
    exhibitId: 'iter-fusion',
    captionFr: 'Aile Espace & Énergie — Fusion magnétique ITER (Q ≥ 10) et observatoire spatial LISA.',
    captionAr: 'جناح الفضاء والطاقة — مفاعل الاندماج المغناطيسي ITER ومرصد موجات الجاذبية LISA.',
  },
  {
    t: 0.88,
    exhibitId: 'open-food-facts',
    captionFr: 'Aile Communs & IA — Open Food Facts, PETase et l’IA frugale neuromorphique.',
    captionAr: 'جناح المشاعات والذكاء — أوبن فود فاكتس وإنزيم PETase والذكاء الاصطناعي الرشيد.',
  },
];

export function GuidedTourCurve() {
  const { camera, gl } = useThree();
  const tourActive = useMuseumStore((s) => s.tourActive);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);
  const setTourActive = useMuseumStore((s) => s.setTourActive);
  const setActiveExhibit = useMuseumStore((s) => s.setActiveExhibit);
  const announce = useMuseumStore((s) => s.announce);
  const lang = useMuseumStore((s) => s.lang);

  const progressRef = useRef(0);
  const lastChapterIdxRef = useRef(-1);

  // Smooth closed CatmullRomCurve3 connecting the Open Rotunda and all 4 Radial Wings
  const { positionCurve, lookAtCurve } = useMemo(() => {
    const posCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 3.6, 11.2), // Rotunda entrance gazing up at JWST
        new THREE.Vector3(0.5, 2.9, -5.8), // Vie & Santé inner ring (CRISPR / Artha)
        new THREE.Vector3(-2.6, 2.7, -14.2), // Vie & Santé 2046 terrace (mRNA)
        new THREE.Vector3(7.2, 3.1, -6.5), // Transition to Terre & Climat
        new THREE.Vector3(14.0, 2.7, -1.8), // Terre & Climat 2046 terrace (MOF / CarbFix)
        new THREE.Vector3(7.2, 3.1, 7.2), // Transition to Espace & Énergie
        new THREE.Vector3(1.8, 2.8, 14.2), // Espace & Énergie 2046 terrace (ITER / LISA)
        new THREE.Vector3(-7.5, 3.1, 6.2), // Transition to Communs & IA
        new THREE.Vector3(-13.8, 2.7, 0.0), // Communs & IA wing (Open Food Facts / Neuromorphic)
        new THREE.Vector3(-5.8, 3.4, 7.8), // Sweeping return to Rotunda
      ],
      true,
      'catmullrom',
      0.5
    );

    const tgtCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 4.2, 0), // JWST under Oculus
        new THREE.Vector3(0.5, 2.1, -10.5), // CRISPR
        new THREE.Vector3(-3.8, 2.1, -18.5), // mRNA 2046
        new THREE.Vector3(10.5, 2.1, -2.5), // Ocean Cleanup
        new THREE.Vector3(18.5, 2.1, -1.0), // MOF / CarbFix
        new THREE.Vector3(3.8, 2.1, 18.5), // ITER
        new THREE.Vector3(-2.5, 2.1, 18.5), // LISA
        new THREE.Vector3(-10.5, 2.1, 1.5), // PETase
        new THREE.Vector3(-18.5, 2.1, 0.0), // Neuromorphic AI
        new THREE.Vector3(0, 3.6, 0), // Back to Rotunda JWST
      ],
      true,
      'catmullrom',
      0.5
    );

    return { positionCurve: posCurve, lookAtCurve: tgtCurve };
  }, []);

  // Immediate interruption upon any user pointer click/drag or wheel gesture
  useEffect(() => {
    if (!tourActive) {
      lastChapterIdxRef.current = -1;
      return;
    }

    const dom = gl.domElement;
    const interruptTour = () => {
      setTourActive(false);
    };

    dom.addEventListener('pointerdown', interruptTour, { passive: true });
    dom.addEventListener('wheel', interruptTour, { passive: true });
    return () => {
      dom.removeEventListener('pointerdown', interruptTour);
      dom.removeEventListener('wheel', interruptTour);
    };
  }, [tourActive, gl.domElement, setTourActive]);

  useFrame((_, delta) => {
    if (!tourActive) return;

    const dt = Math.min(delta, 0.1);
    const speedScale = reducedMotion ? 0.35 : 1.0;
    progressRef.current = (progressRef.current + (dt * speedScale) / TOUR_DURATION_SECONDS) % 1.0;

    const t = progressRef.current;
    positionCurve.getPointAt(t, desiredPos);
    lookAtCurve.getPointAt(t, lookTarget);

    // Smooth maath damping for camera position
    easing.damp3(camera.position, desiredPos, 0.45, dt);

    // Smooth Quaternion.slerp for cinematic gaze
    lookMatrix.lookAt(camera.position, lookTarget, upVec);
    targetQuat.setFromRotationMatrix(lookMatrix);
    camera.quaternion.slerp(targetQuat, 1 - Math.exp(-3.5 * dt));

    // Fire discrete narrative chapter updates only when crossing chapter thresholds (max 6x/min)
    let chapterIdx = 0;
    for (let i = TOUR_CHAPTERS.length - 1; i >= 0; i--) {
      if (t >= TOUR_CHAPTERS[i].t) {
        chapterIdx = i;
        break;
      }
    }
    if (chapterIdx !== lastChapterIdxRef.current) {
      lastChapterIdxRef.current = chapterIdx;
      const ch = TOUR_CHAPTERS[chapterIdx];
      announce(lang === 'fr' ? ch.captionFr : ch.captionAr);
      if (ch.exhibitId) setActiveExhibit(ch.exhibitId);
    }
  });

  return null;
}
