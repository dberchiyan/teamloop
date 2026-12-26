import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { useMediaQuery } from '../hooks/use-media-query';
import { cn } from '../lib/cn';
import { MOTION } from '../lib/motion';

export interface DialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly description?: string;
  readonly variant?: 'modal' | 'drawer' | 'finder';
  readonly drawerSize?: 'md' | 'wide';
  readonly bodyClassName?: string;
  readonly children: ReactNode;
  readonly footer?: ReactNode;
  readonly headerExtra?: ReactNode;
}

/** A11Y-3 & RESP-4: Radix Dialog supporting Talmo centered modal, detached right drawer, mobile bottom sheet, and ⌘K finder. */
export const Dialog = ({
  open,
  onOpenChange,
  title,
  description,
  variant = 'modal',
  drawerSize = 'md',
  bodyClassName,
  children,
  footer,
  headerExtra,
}: DialogProps): ReactNode => {
  const { t } = useTranslation('common');
  const prefersReduced = useReducedMotion();
  const isMobile = useMediaQuery('(max-width: 760px)');

  const isDrawer = variant === 'drawer';
  const isFinder = variant === 'finder';

  const desktopDrawerMotion = {
    initial: { x: prefersReduced ? 0 : '104%', opacity: prefersReduced ? 0 : 1 },
    animate: { x: 0, opacity: 1 },
    exit: { x: prefersReduced ? 0 : '104%', opacity: prefersReduced ? 0 : 1 },
  };

  const mobileSheetMotion = {
    initial: { y: prefersReduced ? 0 : '100%', opacity: prefersReduced ? 0 : 1 },
    animate: { y: 0, opacity: 1 },
    exit: { y: prefersReduced ? 0 : '100%', opacity: prefersReduced ? 0 : 1 },
  };

  const modalMotion = {
    initial: { opacity: 0, scale: prefersReduced ? 1 : 0.96, y: prefersReduced ? 0 : 12 },
    animate: { opacity: 1, scale: 1, y: 0 },
    exit: { opacity: 0, scale: prefersReduced ? 1 : 0.97, y: prefersReduced ? 0 : 8 },
  };

  const panelMotion = isFinder
    ? modalMotion
    : isMobile
      ? mobileSheetMotion
      : isDrawer
        ? desktopDrawerMotion
        : modalMotion;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open ? (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <m.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: MOTION.DURATION_FAST }}
                className="fixed inset-0 z-50 bg-scrim backdrop-blur-[1px]"
              />
            </DialogPrimitive.Overlay>

            <DialogPrimitive.Content asChild forceMount aria-describedby={description ? undefined : undefined}>
              <m.div
                {...panelMotion}
                transition={{ duration: MOTION.DURATION_DRAWER, ease: MOTION.EASE_OUT_EXPO }}
                className={cn(
                  'fixed z-50 flex flex-col overflow-hidden outline-none',
                  isFinder &&
                    'top-[12dvh] left-1/2 w-[min(38.75rem,calc(100%-1.5rem))] -translate-x-1/2 rounded-task app-modal max-h-[74dvh]',
                  !isFinder && isMobile && 'inset-x-0 bottom-0 max-h-[92dvh] w-full rounded-t-[1.5rem] app-drawer',
                  !isFinder &&
                    !isMobile &&
                    isDrawer &&
                    drawerSize === 'wide' &&
                    'top-2.5 right-2.5 bottom-2.5 w-[min(60rem,calc(100%-1.5rem))] rounded-xl app-drawer',
                  !isFinder &&
                    !isMobile &&
                    isDrawer &&
                    drawerSize !== 'wide' &&
                    'top-2.5 right-2.5 bottom-2.5 w-[min(42rem,calc(100%-1.5rem))] rounded-xl app-drawer',
                  !isFinder &&
                    !isMobile &&
                    !isDrawer &&
                    'top-1/2 left-1/2 w-[min(32.5rem,calc(100%-2rem))] max-h-[calc(100dvh-2.5rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl app-modal',
                )}
              >
                {!isFinder && isMobile ? (
                  <div className="flex justify-center pt-2.5 pb-1" aria-hidden="true">
                    <span className="h-1 w-10 rounded-full bg-well" />
                  </div>
                ) : null}

                {isFinder ? (
                  <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
                ) : (
                  <div className="flex items-start justify-between gap-3 border-b border-line px-6 pt-5 pb-3.5">
                    <div className="min-w-0">
                      <DialogPrimitive.Title className="text-h2 text-fg">{title}</DialogPrimitive.Title>
                      {description ? (
                        <DialogPrimitive.Description className="text-body-sm mt-1 text-muted">
                          {description}
                        </DialogPrimitive.Description>
                      ) : (
                        <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {headerExtra}
                      <DialogPrimitive.Close asChild>
                        <button
                          type="button"
                          aria-label={t('actions.close')}
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-raised text-muted app-hairline transition-colors hover:bg-surface-2 hover:text-fg"
                        >
                          <X className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
                        </button>
                      </DialogPrimitive.Close>
                    </div>
                  </div>
                )}

                <div className={cn('flex-1 overflow-y-auto', isFinder ? 'p-0' : 'px-6 py-5', bodyClassName)}>
                  {children}
                </div>

                {footer ? (
                  <div className="flex items-center justify-end gap-2.5 border-t border-line bg-surface px-6 py-3.5">
                    {footer}
                  </div>
                ) : null}
              </m.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        ) : null}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
};
