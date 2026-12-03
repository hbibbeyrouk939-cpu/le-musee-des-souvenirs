import { useEffect, useRef } from 'react';
import { PerformanceMonitor } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useMuseumStore } from '../store/useMuseumStore';

export interface PerformanceGuardProps {
  onDprChange: (dpr: number) => void;
}

declare global {
  interface Window {
    __MUSEUM_DEBUG__?: {
      getRendererInfo: () => {
        calls: number;
        triangles: number;
        geometries: number;
        textures: number;
      };
      simulateContextLoss: () => void;
    };
  }
}

export function PerformanceGuard({ onDprChange }: PerformanceGuardProps) {
  const { gl } = useThree();
  const qualityTier = useMuseumStore((s) => s.qualityTier);
  const setQualityTier = useMuseumStore((s) => s.setQualityTier);
  const setMode = useMuseumStore((s) => s.setMode);
  const announce = useMuseumStore((s) => s.announce);
  const lang = useMuseumStore((s) => s.lang);
  const recoveryTimerRef = useRef<number | null>(null);

  // Register webglcontextlost & webglcontextrestored + expose renderer.info debug helper
  useEffect(() => {
    const dom = gl.domElement;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      announce(
        lang === 'fr'
          ? 'Contexte WebGL interrompu — tentative de restauration automatique…'
          : 'انقطع سياق WebGL — جاري محاولة الاستعادة التلقائية…'
      );

      // Graceful fallback to Mode Sobre 2D if WebGL context does not recover within 2.5s
      recoveryTimerRef.current = window.setTimeout(() => {
        setMode('2d');
        announce(
          lang === 'fr'
            ? 'Bascule automatique vers le Mode Sobre 2D (Accessibilité) suite à une perte WebGL.'
            : 'تم التراجع التلقائي النظيف إلى الوضع الاقتصادي 2D لتعذّر سياق WebGL.'
        );
      }, 2500);
    };

    const handleContextRestored = () => {
      if (recoveryTimerRef.current !== null) {
        window.clearTimeout(recoveryTimerRef.current);
        recoveryTimerRef.current = null;
      }
      announce(
        lang === 'fr'
          ? 'Contexte WebGL restauré avec succès.'
          : 'تمت استعادة سياق WebGL بنجاح.'
      );
    };

    dom.addEventListener('webglcontextlost', handleContextLost, false);
    dom.addEventListener('webglcontextrestored', handleContextRestored, false);

    window.__MUSEUM_DEBUG__ = {
      getRendererInfo: () => ({
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
      }),
      simulateContextLoss: () => {
        gl.forceContextLoss();
      },
    };

    return () => {
      if (recoveryTimerRef.current !== null) {
        window.clearTimeout(recoveryTimerRef.current);
      }
      dom.removeEventListener('webglcontextlost', handleContextLost);
      dom.removeEventListener('webglcontextrestored', handleContextRestored);
      delete window.__MUSEUM_DEBUG__;
    };
  }, [gl, setMode, announce, lang]);

  return (
    <PerformanceMonitor
      flipflops={3}
      onDecline={() => {
        onDprChange(1);
        if (qualityTier === 'ultra') {
          setQualityTier('balanced');
          announce(
            lang === 'fr'
              ? 'Qualité ajustée automatiquement en mode Équilibré pour préserver la fluidité.'
              : 'تم تخفيض الجودة تلقائياً إلى الوضع المتوازن للحفاظ على سلاسة الإطارات.'
          );
        }
      }}
      onIncline={() => {
        if (qualityTier === 'ultra') {
          onDprChange(Math.min(window.devicePixelRatio || 1, 2));
        }
      }}
      onFallback={() => {
        onDprChange(1);
        setQualityTier('balanced');
      }}
    />
  );
}
