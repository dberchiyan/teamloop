import { zodResolver } from '@hookform/resolvers/zod';
import {
  type CreateMemberRequest,
  CreateMemberRequestSchema,
  type MemberResponse,
  type UpdateMemberRequest,
  UpdateMemberRequestSchema,
  USER_ROLE_VALUES,
  USER_ROLES,
  type UserRole,
} from '@teamloop/contracts';
import { type ReactNode, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { isApiError } from '@/shared/api/api-error';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Select } from '@/shared/ui/select';

import { useCreateMemberMutation, useUpdateMemberMutation } from '../hooks/use-team-queries';

export interface MemberFormDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly member?: MemberResponse;
}

/** FORM-1..3: Dialog for adding or editing a workspace member and assigning their role. */
export const MemberFormDialog = ({ open, onOpenChange, member }: MemberFormDialogProps): ReactNode => {
  const { t } = useTranslation(['team', 'common', 'validation', 'errors']);
  const isEditing = member !== undefined;
  const createMutation = useCreateMemberMutation();
  const updateMutation = useUpdateMemberMutation();
  const [formError, setFormError] = useState<string | null>(null);

  const createForm = useForm<CreateMemberRequest>({
    resolver: zodResolver(CreateMemberRequestSchema),
    mode: 'onSubmit',
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      role: USER_ROLES.DEVELOPER,
    },
  });

  const editForm = useForm<UpdateMemberRequest>({
    resolver: zodResolver(UpdateMemberRequestSchema),
    mode: 'onSubmit',
    defaultValues: {
      fullName: member?.fullName ?? '',
      role: member?.role ?? USER_ROLES.DEVELOPER,
      isActive: member?.isActive ?? true,
      version: member?.version ?? 0,
    },
  });

  const roleOptions = USER_ROLE_VALUES.map((role) => ({
    value: role,
    label: t(`common:roles.${role}`),
  }));

  const translateErr = (msg: string | undefined): string => {
    if (!msg) {
      return '';
    }
    return msg.startsWith('validation.') ? t(`validation:${msg.slice('validation.'.length)}` as never) : msg;
  };

  const handleCreate = createForm.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const created = await createMutation.mutateAsync(values);
      toast.success(t('team:member.createdToast', { name: created.fullName }));
      onOpenChange(false);
    } catch (err: unknown) {
      if (isApiError(err)) {
        const emailDetail = err.details.find((d) => d.field === 'email');
        if (emailDetail) {
          createForm.setError('email', { type: 'server', message: emailDetail.message });
          return;
        }
        setFormError(err.message);
        return;
      }
      setFormError(t('errors:INTERNAL_ERROR'));
    }
  });

  const handleUpdate = editForm.handleSubmit(async (values) => {
    if (!member) {
      return;
    }
    setFormError(null);
    try {
      const updated = await updateMutation.mutateAsync({ memberId: member.id, body: values });
      toast.success(t('team:member.updatedToast', { name: updated.fullName }));
      onOpenChange(false);
    } catch (err: unknown) {
      setFormError(isApiError(err) ? err.message : t('errors:INTERNAL_ERROR'));
    }
  });

  const editRole = useWatch({ control: editForm.control, name: 'role' });
  const createRole = useWatch({ control: createForm.control, name: 'role' });
  const editIsActive = useWatch({ control: editForm.control, name: 'isActive' });

  const isSubmitting = isEditing ? editForm.formState.isSubmitting : createForm.formState.isSubmitting;
  const activeRole = isEditing ? (editRole ?? member.role) : createRole;

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? t('team:member.editTitle') : t('team:member.addTitle')}
      footer={
        <>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              onOpenChange(false);
            }}
            disabled={isSubmitting}
          >
            {t('common:actions.cancel')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={isSubmitting}
            onClick={() => {
              void (isEditing ? handleUpdate() : handleCreate());
            }}
          >
            {isEditing ? t('common:actions.save') : t('common:actions.create')}
          </Button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          void (isEditing ? handleUpdate(e) : handleCreate(e));
        }}
        noValidate
        className="space-y-4"
      >
        <div>
          <Label htmlFor="member-fullname">{t('team:member.fullNameLabel')}</Label>
          <Input
            id="member-fullname"
            placeholder={t('team:member.fullNamePlaceholder')}
            className="mt-1.5"
            {...(isEditing ? editForm.register('fullName') : createForm.register('fullName'))}
          />
          <p className="mt-1 min-h-[1rem] text-[0.75rem] font-semibold text-bad">
            {translateErr(
              isEditing ? editForm.formState.errors.fullName?.message : createForm.formState.errors.fullName?.message,
            )}
          </p>
        </div>

        {!isEditing ? (
          <>
            <div>
              <Label htmlFor="member-email">{t('team:member.emailLabel')}</Label>
              <Input
                id="member-email"
                type="email"
                placeholder={t('team:member.emailPlaceholder')}
                className="mt-1.5"
                {...createForm.register('email')}
              />
              <p className="mt-1 min-h-[1rem] text-[0.75rem] font-semibold text-bad">
                {translateErr(createForm.formState.errors.email?.message)}
              </p>
            </div>

            <div>
              <Label htmlFor="member-password">{t('team:member.passwordLabel')}</Label>
              <Input
                id="member-password"
                type="password"
                placeholder={t('team:member.passwordPlaceholder')}
                className="mt-1.5"
                {...createForm.register('password')}
              />
              <p className="mt-1 min-h-[1rem] text-[0.75rem] font-semibold text-bad">
                {translateErr(createForm.formState.errors.password?.message)}
              </p>
            </div>
          </>
        ) : null}

        <div>
          <Label htmlFor="member-role">{t('team:member.roleLabel')}</Label>
          <div className="mt-1.5">
            <Select
              id="member-role"
              value={activeRole}
              onValueChange={(next) => {
                if (isEditing) {
                  editForm.setValue('role', next as UserRole);
                } else {
                  createForm.setValue('role', next as UserRole);
                }
              }}
              options={roleOptions}
            />
          </div>
        </div>

        {isEditing ? (
          <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-[0.875rem] font-semibold text-fg">
            <input
              type="checkbox"
              checked={editIsActive ?? true}
              onChange={(e) => {
                editForm.setValue('isActive', e.target.checked);
              }}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            {t('team:member.activeLabel')}
          </label>
        ) : null}

        <div role="alert" aria-live="polite" className="min-h-[1.25rem] text-[0.8125rem] font-semibold text-bad">
          {formError}
        </div>
      </form>
    </Dialog>
  );
};
