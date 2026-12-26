import { zodResolver } from '@hookform/resolvers/zod';
import { type RegisterRequest, RegisterRequestSchema } from '@teamloop/contracts';
import { m, useReducedMotion } from 'motion/react';
import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate } from 'react-router';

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

import { useCurrentUser, useRegisterMutation } from '../hooks/use-auth-queries';

const SERVER_FIELDS = new Set<keyof RegisterRequest>(['workspaceName', 'fullName', 'email', 'password']);

/** FORM-1..3: Workspace registration page creating a tenant + initial project manager. */
export const RegisterPage = (): ReactNode => {
  const { t } = useTranslation(['auth', 'common', 'validation', 'errors']);
  useDocumentTitle(t('auth:register.title'));
  const headingRef = usePageHeadingFocus();
  const prefersReduced = useReducedMotion();
  const navigate = useNavigate();

  const { data: user } = useCurrentUser();
  const registerMutation = useRegisterMutation();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<RegisterRequest>({
    resolver: zodResolver(RegisterRequestSchema),
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
    defaultValues: { workspaceName: '', fullName: '', email: '', password: '' },
  });

  if (user) {
    return <Navigate to={PATHS.HOME} replace />;
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await registerMutation.mutateAsync(values);
      void navigate(PATHS.HOME, { replace: true });
    } catch (err: unknown) {
      if (isApiError(err)) {
        let mapped = false;
        for (const detail of err.details) {
          if (SERVER_FIELDS.has(detail.field as keyof RegisterRequest)) {
            form.setError(detail.field as keyof RegisterRequest, { type: 'server', message: detail.message });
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

      <main id="main-content" className="mx-auto flex w-full max-w-[27.5rem] flex-1 items-center justify-center py-8">
        <m.section
          initial={prefersReduced ? false : { opacity: 0, y: 20, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: MOTION.DURATION_CARD, ease: MOTION.EASE_OUT_EXPO }}
          className="w-full p-7 app-card"
        >
          <h1 ref={headingRef} tabIndex={-1} className="text-h1 relative inline-block text-fg outline-none">
            <span className="relative">
              {t('auth:register.title')}
              <span aria-hidden="true" className="app-phead-mark" />
            </span>
          </h1>
          <p className="text-body-sm mt-2 text-muted">{t('auth:register.subtitle')}</p>

          <form onSubmit={(e) => void onSubmit(e)} noValidate className="mt-6 space-y-3.5">
            <div>
              <Label htmlFor="reg-workspace">{t('auth:register.workspaceLabel')}</Label>
              <Input
                id="reg-workspace"
                autoComplete="organization"
                placeholder={t('auth:register.workspacePlaceholder')}
                aria-invalid={Boolean(form.formState.errors.workspaceName)}
                className="mt-1.5"
                {...form.register('workspaceName')}
              />
              <p className="mt-1 min-h-[1rem] text-caption font-semibold text-bad">
                {translateFieldError(form.formState.errors.workspaceName?.message)}
              </p>
            </div>

            <div>
              <Label htmlFor="reg-name">{t('auth:register.fullNameLabel')}</Label>
              <Input
                id="reg-name"
                autoComplete="name"
                placeholder={t('auth:register.fullNamePlaceholder')}
                aria-invalid={Boolean(form.formState.errors.fullName)}
                className="mt-1.5"
                {...form.register('fullName')}
              />
              <p className="mt-1 min-h-[1rem] text-caption font-semibold text-bad">
                {translateFieldError(form.formState.errors.fullName?.message)}
              </p>
            </div>

            <div>
              <Label htmlFor="reg-email">{t('auth:register.emailLabel')}</Label>
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder={t('auth:register.emailPlaceholder')}
                aria-invalid={Boolean(form.formState.errors.email)}
                className="mt-1.5"
                {...form.register('email')}
              />
              <p className="mt-1 min-h-[1rem] text-caption font-semibold text-bad">
                {translateFieldError(form.formState.errors.email?.message)}
              </p>
            </div>

            <div>
              <Label htmlFor="reg-password">{t('auth:register.passwordLabel')}</Label>
              <Input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                placeholder={t('auth:register.passwordPlaceholder')}
                aria-invalid={Boolean(form.formState.errors.password)}
                className="mt-1.5"
                {...form.register('password')}
              />
              <p className="mt-1 min-h-[1rem] text-caption font-semibold text-bad">
                {translateFieldError(form.formState.errors.password?.message)}
              </p>
            </div>

            <div role="alert" aria-live="polite" className="min-h-[1.25rem] text-body-sm font-semibold text-bad">
              {formError}
            </div>

            <MagneticButton
              type="submit"
              variant="primary"
              size="lg"
              disabled={form.formState.isSubmitting}
              className="w-full"
            >
              {form.formState.isSubmitting ? t('auth:register.submitting') : t('auth:register.submit')}
            </MagneticButton>
          </form>

          <p className="text-body-sm mt-6 text-center text-muted">
            {t('auth:register.switchPrompt')}{' '}
            <Link to={PATHS.LOGIN} className="font-semibold text-fg underline underline-offset-4 hover:opacity-80">
              {t('auth:register.switchAction')}
            </Link>
          </p>
        </m.section>
      </main>
    </div>
  );
};
