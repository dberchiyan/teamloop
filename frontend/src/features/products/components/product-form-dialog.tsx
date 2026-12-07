import { zodResolver } from '@hookform/resolvers/zod';
import {
  type CreateProductRequest,
  CreateProductRequestSchema,
  PRODUCT_STATUS_VALUES,
  PRODUCT_STATUSES,
  type ProductResponse,
  type ProductStatus,
  type TeamResponse,
  type UpdateProductRequest,
  UpdateProductRequestSchema,
} from '@teamloop/contracts';
import { type ReactNode, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { z } from 'zod';

import { isApiError } from '@/shared/api/api-error';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Input, Textarea } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Select } from '@/shared/ui/select';

import { useCreateProductMutation, useUpdateProductMutation } from '../hooks/use-product-queries';

export interface ProductFormDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly product?: ProductResponse;
  readonly teams: readonly TeamResponse[];
}

/** FORM-1..3: Dialog for creating or editing a product linked to a team. */
export const ProductFormDialog = ({ open, onOpenChange, product, teams }: ProductFormDialogProps): ReactNode => {
  const { t } = useTranslation(['products', 'common', 'validation', 'errors']);
  const isEditing = product !== undefined;
  const createMutation = useCreateProductMutation();
  const updateMutation = useUpdateProductMutation();
  const [formError, setFormError] = useState<string | null>(null);

  const defaultTeamId = product?.teamId ?? teams[0]?.id ?? '';

  const createForm = useForm<z.input<typeof CreateProductRequestSchema>, unknown, CreateProductRequest>({
    resolver: zodResolver(CreateProductRequestSchema),
    mode: 'onSubmit',
    defaultValues: {
      code: '',
      name: '',
      description: '',
      teamId: defaultTeamId,
      status: PRODUCT_STATUSES.ACTIVE,
    },
  });

  const editForm = useForm<UpdateProductRequest>({
    resolver: zodResolver(UpdateProductRequestSchema),
    mode: 'onSubmit',
    defaultValues: {
      name: product?.name ?? '',
      description: product?.description ?? '',
      teamId: defaultTeamId,
      status: product?.status ?? PRODUCT_STATUSES.ACTIVE,
      version: product?.version ?? 0,
    },
  });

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
      toast.success(t('products:createdToast', { code: created.code }));
      onOpenChange(false);
    } catch (err: unknown) {
      if (isApiError(err)) {
        const codeDetail = err.details.find((d) => d.field === 'code');
        if (codeDetail) {
          createForm.setError('code', { type: 'server', message: codeDetail.message });
          return;
        }
        setFormError(err.message);
        return;
      }
      setFormError(t('errors:INTERNAL_ERROR'));
    }
  });

  const handleUpdate = editForm.handleSubmit(async (values) => {
    if (!product) {
      return;
    }
    setFormError(null);
    try {
      await updateMutation.mutateAsync({ productId: product.id, body: values });
      toast.success(t('products:updatedToast'));
      onOpenChange(false);
    } catch (err: unknown) {
      setFormError(isApiError(err) ? err.message : t('errors:INTERNAL_ERROR'));
    }
  });

  const editTeamId = useWatch({ control: editForm.control, name: 'teamId' });
  const createTeamId = useWatch({ control: createForm.control, name: 'teamId' });
  const editStatus = useWatch({ control: editForm.control, name: 'status' });
  const createStatus = useWatch({ control: createForm.control, name: 'status' });

  const isSubmitting = isEditing ? editForm.formState.isSubmitting : createForm.formState.isSubmitting;
  const activeTeamId = isEditing ? (editTeamId ?? defaultTeamId) : createTeamId;
  const activeStatus = isEditing ? (editStatus ?? product.status) : (createStatus ?? PRODUCT_STATUSES.ACTIVE);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? t('products:form.editTitle') : t('products:form.createTitle')}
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
            disabled={isSubmitting || teams.length === 0}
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {!isEditing ? (
            <div>
              <Label htmlFor="product-code">{t('products:form.codeLabel')}</Label>
              <Input
                id="product-code"
                placeholder={t('products:form.codePlaceholder')}
                className="mt-1.5 uppercase"
                {...createForm.register('code')}
              />
              <p className="mt-1 min-h-[1rem] text-[0.75rem] font-semibold text-bad">
                {translateErr(createForm.formState.errors.code?.message)}
              </p>
            </div>
          ) : null}

          <div className={isEditing ? 'sm:col-span-3' : 'sm:col-span-2'}>
            <Label htmlFor="product-name">{t('products:form.nameLabel')}</Label>
            <Input
              id="product-name"
              placeholder={t('products:form.namePlaceholder')}
              className="mt-1.5"
              {...(isEditing ? editForm.register('name') : createForm.register('name'))}
            />
            <p className="mt-1 min-h-[1rem] text-[0.75rem] font-semibold text-bad">
              {translateErr(
                isEditing ? editForm.formState.errors.name?.message : createForm.formState.errors.name?.message,
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="product-team">{t('products:form.teamLabel')}</Label>
            <div className="mt-1.5">
              {teams.length === 0 ? (
                <p className="text-body-sm text-bad">{t('products:form.noTeamsHint')}</p>
              ) : (
                <Select
                  id="product-team"
                  value={activeTeamId}
                  onValueChange={(next) => {
                    if (isEditing) {
                      editForm.setValue('teamId', next);
                    } else {
                      createForm.setValue('teamId', next);
                    }
                  }}
                  placeholder={t('products:form.teamPlaceholder')}
                  options={teams.map((team) => ({ value: team.id, label: team.name }))}
                />
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="product-status">{t('products:form.statusLabel')}</Label>
            <div className="mt-1.5">
              <Select
                id="product-status"
                value={activeStatus}
                onValueChange={(next) => {
                  if (isEditing) {
                    editForm.setValue('status', next as ProductStatus);
                  } else {
                    createForm.setValue('status', next as ProductStatus);
                  }
                }}
                options={PRODUCT_STATUS_VALUES.map((st) => ({
                  value: st,
                  label: t(`common:productStatuses.${st}`),
                }))}
              />
            </div>
          </div>
        </div>

        <div>
          <Label htmlFor="product-description">{t('products:form.descriptionLabel')}</Label>
          <Textarea
            id="product-description"
            placeholder={t('products:form.descriptionPlaceholder')}
            className="mt-1.5"
            {...(isEditing ? editForm.register('description') : createForm.register('description'))}
          />
        </div>

        <div role="alert" aria-live="polite" className="min-h-[1.25rem] text-[0.8125rem] font-semibold text-bad">
          {formError}
        </div>
      </form>
    </Dialog>
  );
};
