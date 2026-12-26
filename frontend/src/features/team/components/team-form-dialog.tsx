import { zodResolver } from '@hookform/resolvers/zod';
import {
  type CreateTeamRequest,
  CreateTeamRequestSchema,
  type MemberResponse,
  type TeamResponse,
  type UpdateTeamRequest,
  UpdateTeamRequestSchema,
} from '@teamloop/contracts';
import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { z } from 'zod';

import { isApiError } from '@/shared/api/api-error';
import { RolePill } from '@/shared/components/status-badge';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Input, Textarea } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';

import { useCreateTeamMutation, useUpdateTeamMutation } from '../hooks/use-team-queries';

export interface TeamFormDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly team?: TeamResponse;
  readonly members: readonly MemberResponse[];
}

/** FORM-1..3: Create or edit a team with initial member selection chips. */
export const TeamFormDialog = ({ open, onOpenChange, team, members }: TeamFormDialogProps): ReactNode => {
  const { t } = useTranslation(['team', 'common', 'validation', 'errors']);
  const isEditing = team !== undefined;
  const createMutation = useCreateTeamMutation();
  const updateMutation = useUpdateTeamMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const createForm = useForm<z.input<typeof CreateTeamRequestSchema>, unknown, CreateTeamRequest>({
    resolver: zodResolver(CreateTeamRequestSchema),
    mode: 'onSubmit',
    defaultValues: { name: '', description: '', memberIds: [] },
  });

  const editForm = useForm<UpdateTeamRequest>({
    resolver: zodResolver(UpdateTeamRequestSchema),
    mode: 'onSubmit',
    defaultValues: {
      name: team?.name ?? '',
      description: team?.description ?? '',
      version: team?.version ?? 0,
    },
  });

  const toggleMember = (memberId: string): void => {
    setSelectedIds((prev) => {
      const next = prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId];
      createForm.setValue('memberIds', next);
      return next;
    });
  };

  const handleCreate = createForm.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const created = await createMutation.mutateAsync({ ...values, memberIds: selectedIds });
      toast.success(t('team:team.createdToast', { name: created.name }));
      onOpenChange(false);
    } catch (err: unknown) {
      if (isApiError(err)) {
        const nameDetail = err.details.find((d) => d.field === 'name');
        if (nameDetail) {
          createForm.setError('name', { type: 'server', message: nameDetail.message });
          return;
        }
        setFormError(err.message);
        return;
      }
      setFormError(t('errors:INTERNAL_ERROR'));
    }
  });

  const handleUpdate = editForm.handleSubmit(async (values) => {
    if (!team) {
      return;
    }
    setFormError(null);
    try {
      await updateMutation.mutateAsync({ teamId: team.id, body: values });
      toast.success(t('team:team.updatedToast'));
      onOpenChange(false);
    } catch (err: unknown) {
      setFormError(isApiError(err) ? err.message : t('errors:INTERNAL_ERROR'));
    }
  });

  const translateErr = (msg: string | undefined): string => {
    if (!msg) {
      return '';
    }
    return msg.startsWith('validation.') ? t(`validation:${msg.slice('validation.'.length)}` as never) : msg;
  };

  const isSubmitting = isEditing ? editForm.formState.isSubmitting : createForm.formState.isSubmitting;

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? t('team:team.editTitle') : t('team:team.createTitle')}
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
          <Label htmlFor="team-name">{t('team:team.nameLabel')}</Label>
          <Input
            id="team-name"
            placeholder={t('team:team.namePlaceholder')}
            className="mt-1.5"
            {...(isEditing ? editForm.register('name') : createForm.register('name'))}
          />
          <p className="mt-1 min-h-[1rem] text-caption font-semibold text-bad">
            {translateErr(
              isEditing ? editForm.formState.errors.name?.message : createForm.formState.errors.name?.message,
            )}
          </p>
        </div>

        <div>
          <Label htmlFor="team-description">{t('team:team.descriptionLabel')}</Label>
          <Textarea
            id="team-description"
            placeholder={t('team:team.descriptionPlaceholder')}
            className="mt-1.5"
            {...(isEditing ? editForm.register('description') : createForm.register('description'))}
          />
        </div>

        {!isEditing && members.length > 0 ? (
          <div>
            <Label>{t('team:team.membersLabel')}</Label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {members.map((member) => {
                const isSelected = selectedIds.includes(member.id);
                return (
                  <button
                    key={member.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      toggleMember(member.id);
                    }}
                    className={cn(
                      'flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-pill px-2.5 py-1.5 text-left text-body-sm font-semibold transition-colors',
                      isSelected ? 'bg-brand text-brand-ink' : 'bg-surface-2 text-fg app-hairline hover:bg-well',
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Avatar name={member.fullName} role={member.role} size="sm" />
                      <span className="truncate">{member.fullName}</span>
                    </span>
                    {!isSelected ? (
                      <span className="shrink-0">
                        <RolePill role={member.role} isCompact />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div role="alert" aria-live="polite" className="min-h-[1.25rem] text-body-sm font-semibold text-bad">
          {formError}
        </div>
      </form>
    </Dialog>
  );
};
