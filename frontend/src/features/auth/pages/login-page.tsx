import { zodResolver } from '@hookform/resolvers/zod';
import { type LoginRequest, LoginRequestSchema } from '@teamloop/contracts';
import { m, useReducedMotion } from 'motion/react';
import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';

import { isApiError } from '@/shared/api/api-error';
import { MagneticButton } from '@/shared/components/magnetic-button';
import { useDocumentTitle } from '@/shared/hooks/use-document-title';
import { usePageHeadingFocus } from '@/shared/hooks/use-page-heading-focus';
import { MOTION } from '@/shared/lib/motion';
import { PATHS } from '@/shared/lib/paths';
import { BrandMark } from '@/shared/ui/brand-mark';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { ThemeToggle } from '@/shared/ui/theme-toggle';

import { useCurrentUser, useLoginMutation } from '../hooks/use-auth-queries';

const SERVER_FIELDS = new Set<keyof LoginRequest>(['email', 'password']);

interface LocationState {
  readonly from?: string;
  readonly reason?: string;
}

/** NAV-3 & FORM-1..3: Minimalist Talmo-styled sign-in screen. */
export const LoginPage = (): ReactNode => {
  const { t } = useTranslation(['auth', 'common', 'validation', 'errors']);
  useDocumentTitle(t('auth:login.title'));
  const headingRef = usePageHeadingFocus();
  const prefersReduced = useReducedMotion();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LocationState | null) ?? null;

  const { data: user } = useCurrentUser();
  const loginMutation = useLoginMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const displayedError = formError ?? (state?.reason === 'expired' ? t('common:states.sessionExpired') : null);

  const form = useForm<LoginRequest>({
    resolver: zodResolver(LoginRequestSchema),
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
    defaultValues: { email: '', password: '' },
  });

  if (user) {
    return <Navigate to={state?.from ?? PATHS.HOME} replace />;
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await loginMutation.mutateAsync(values);
      void navigate(state?.from ?? PATHS.HOME, { replace: true });
    } catch (err: unknown) {
      if (isApiError(err)) {
        let mapped = false;
        for (const detail of err.details) {
          if (SERVER_FIELDS.has(detail.field as keyof LoginRequest)) {
            form.setError(detail.field as keyof LoginRequest, { type: 'server', message: detail.message });
            mapped = true;
          }
        }
        if (!mapped) {
          setFormError(err.message);
        }
        return;
      }
      setFormError(t('errors:INTERNAL_ERROR'));
    }
  });

  const translateFieldError = (msg: string | undefined): string => {
    if (!msg) {
      return '';
    }
    if (msg.startsWith('validation.')) {
      return t(`validation:${msg.slice('validation.'.length)}` as never);
    }
    return msg;
  };

  return (
    <div className="flex min-h-dvh flex-col bg-paper px-4 py-6">
      <div className="mx-auto flex w-full max-w-page items-center justify-between">
        <a
          href={PATHS.HOME}
          className="flex items-center gap-3 rounded-[12px] outline-none transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-brand"
        >
          <BrandMark />
          <div>
            <div className="text-wordmark leading-none font-bold text-fg">{t('common:appName')}</div>
            <div className="mt-1 text-micro font-semibold text-muted">{t('common:appTagline')}</div>
          </div>
        </a>
        <ThemeToggle />
      </div>

      <main id="main-content" className="mx-auto flex w-full max-w-[26.5rem] flex-1 items-center justify-center py-10">
        <m.section
          initial={prefersReduced ? false : { opacity: 0, y: 20, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: MOTION.DURATION_CARD, ease: MOTION.EASE_OUT_EXPO }}
          className="w-full p-7 app-card"
        >
          <h1 ref={headingRef} tabIndex={-1} className="text-h1 relative inline-block text-fg outline-none">
            <span className="relative">
              {t('auth:login.title')}
              <span aria-hidden="true" className="app-phead-mark" />
            </span>
          </h1>
          <p className="text-body-sm mt-2 text-muted">{t('auth:login.subtitle')}</p>

          <form onSubmit={(e) => void onSubmit(e)} noValidate className="mt-6 space-y-4">
            <div>
              <Label htmlFor="login-email">{t('auth:login.emailLabel')}</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder={t('auth:login.emailPlaceholder')}
                aria-invalid={Boolean(form.formState.errors.email)}
                aria-describedby="login-email-error"
                className="mt-1.5"
                {...form.register('email')}
              />
              <p id="login-email-error" className="mt-1 min-h-[1rem] text-caption font-semibold text-bad">
                {translateFieldError(form.formState.errors.email?.message)}
              </p>
            </div>

            <div>
              <Label htmlFor="login-password">{t('auth:login.passwordLabel')}</Label>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder={t('auth:login.passwordPlaceholder')}
                aria-invalid={Boolean(form.formState.errors.password)}
                aria-describedby="login-password-error"
                className="mt-1.5"
                {...form.register('password')}
              />
              <p id="login-password-error" className="mt-1 min-h-[1rem] text-caption font-semibold text-bad">
                {translateFieldError(form.formState.errors.password?.message)}
              </p>
            </div>

            <div role="alert" aria-live="polite" className="min-h-[1.25rem] text-body-sm font-semibold text-bad">
              {displayedError}
            </div>

            <MagneticButton
              type="submit"
              variant="primary"
              size="lg"
              disabled={form.formState.isSubmitting}
              className="w-full"
            >
              {form.formState.isSubmitting ? t('auth:login.submitting') : t('auth:login.submit')}
            </MagneticButton>
          </form>

          <p className="text-body-sm mt-6 text-center text-muted">
            {t('auth:login.switchPrompt')}{' '}
            <Link to={PATHS.REGISTER} className="font-semibold text-fg underline underline-offset-4 hover:opacity-80">
              {t('auth:login.switchAction')}
            </Link>
          </p>
        </m.section>
      </main>
    </div>
  );
};
