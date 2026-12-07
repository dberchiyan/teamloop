import { m, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import type { MouseEvent, ReactNode } from 'react';

import { Button, type ButtonProps } from '../ui/button';

const PULL_STRENGTH = 0.22;

/** MOT-1 & MOT-3: Talmo magnetic primary CTA wrapper subtly pulling toward pointer on hover. */
export const MagneticButton = ({ children, ...props }: ButtonProps): ReactNode => {
  const prefersReduced = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 260, damping: 20, mass: 0.5 });
  const y = useSpring(rawY, { stiffness: 260, damping: 20, mass: 0.5 });

  const handleMove = (event: MouseEvent<HTMLDivElement>): void => {
    if (prefersReduced) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    rawX.set(dx * PULL_STRENGTH);
    rawY.set(dy * PULL_STRENGTH);
  };

  const handleLeave = (): void => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <m.div
      {...(prefersReduced ? {} : { style: { x, y } })}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="inline-flex"
    >
      <Button {...props}>{children}</Button>
    </m.div>
  );
};
