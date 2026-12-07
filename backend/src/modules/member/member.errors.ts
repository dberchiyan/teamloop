import { BusinessRuleException, ConflictException } from '../../common/exception/api-exception.js';

/** CORE-24: Member module domain error factory. */
export const MemberError = {
  emailTaken: (): ConflictException => new ConflictException('errors.member.emailTaken', { field: 'email' }),
  cannotDeleteSelf: (): BusinessRuleException => new BusinessRuleException('errors.member.cannotDeleteSelf'),
  cannotDeactivateSelf: (): BusinessRuleException => new BusinessRuleException('errors.member.cannotDeactivateSelf'),
  lastProjectManager: (): BusinessRuleException =>
    new BusinessRuleException('errors.member.lastProjectManager', { field: 'role' }),
} as const;
