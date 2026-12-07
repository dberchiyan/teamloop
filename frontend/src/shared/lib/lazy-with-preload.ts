import { type ComponentType, lazy, type LazyExoticComponent } from 'react';

export type PageComponent = ComponentType<Record<string, never>>;

export type PreloadableComponent = LazyExoticComponent<PageComponent> & {
  preload: () => Promise<{ default: PageComponent }>;
};

/** ARCH-30 & PERF-1: Lazy-load page modules with intent-triggered preloading. */
export const lazyWithPreload = (factory: () => Promise<{ default: PageComponent }>): PreloadableComponent => {
  let pending: Promise<{ default: PageComponent }> | undefined;
  const load = (): Promise<{ default: PageComponent }> => {
    pending ??= factory();
    return pending;
  };
  const Component = lazy(load) as PreloadableComponent;
  Component.preload = load;
  return Component;
};
