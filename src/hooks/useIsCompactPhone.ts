import { useEffect, useState } from 'react';

export interface CompactPhoneState {
  /** 일반 스마트폰 여부 (짧은 변 <= 500px && (coarse pointer || width <= 960)) */
  isCompactPhone: boolean;
  /** 세로 방향 여부 (innerWidth < innerHeight) */
  isPortrait: boolean;
  width: number;
  height: number;
}

function measureViewport(): CompactPhoneState {
  if (typeof window === 'undefined') {
    return { isCompactPhone: false, isPortrait: false, width: 1280, height: 720 };
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const shortSide = Math.min(width, height);
  const isCoarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const isCompactPhone = shortSide <= 500 && (isCoarsePointer || width <= 960);
  const isPortrait = width < height;
  return { isCompactPhone, isPortrait, width, height };
}

/**
 * 일반 스마트폰(짧은 변 <= 500px)과 세로/가로 방향 전환을 감지하는 훅.
 * 폴더블 펼친 화면이나 태블릿(짧은 변 > 500px)은 기존 태블릿 기준으로 유지합니다.
 */
export function useIsCompactPhone(): CompactPhoneState {
  const [state, setState] = useState<CompactPhoneState>(() => measureViewport());

  useEffect(() => {
    let rafId: number | null = null;
    const handleUpdate = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        const next = measureViewport();
        setState((prev) =>
          prev.isCompactPhone === next.isCompactPhone &&
          prev.isPortrait === next.isPortrait &&
          prev.width === next.width &&
          prev.height === next.height
            ? prev
            : next,
        );
      });
    };

    window.addEventListener('resize', handleUpdate);
    window.addEventListener('orientationchange', handleUpdate);
    window.visualViewport?.addEventListener('resize', handleUpdate);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleUpdate);
      window.removeEventListener('orientationchange', handleUpdate);
      window.visualViewport?.removeEventListener('resize', handleUpdate);
    };
  }, []);

  return state;
}
