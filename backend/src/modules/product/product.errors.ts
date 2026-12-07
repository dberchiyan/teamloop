import { BusinessRuleException, ConflictException } from '../../common/exception/api-exception.js';

/** CORE-24: Product module domain error factory. */
export const ProductError = {
  codeTaken: (code: string): ConflictException =>
    new ConflictException('errors.product.codeTaken', { field: 'code', args: { code } }),
  teamNotFound: (): BusinessRuleException =>
    new BusinessRuleException('errors.product.teamNotFound', { field: 'teamId' }),
} as const;
