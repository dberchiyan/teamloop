import { type RefObject, useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

let hasCompletedInitialRender = false;

/** ARCH-36 & A11Y-3: Move focus to page <h1> only on in-app route changes so initial Tab hits Skip link. */
export const usePageHeadingFocus = (): RefObject<HTMLHeadingElement | null> => {
  const ref = useRef<HTMLHeadingElement | null>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!hasCompletedInitialRender) {
      hasCompletedInitialRender = true;
      return;
    }
    ref.current?.focus({ preventScroll: true });
  }, [pathname]);

  return ref;
};
