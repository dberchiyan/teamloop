import { BusinessRuleException, ConflictException } from '../../common/exception/api-exception.js';

/** CORE-24: Team module domain error factory. */
export const TeamError = {
  nameTaken: (): ConflictException => new ConflictException('errors.team.nameTaken', { field: 'name' }),
  memberNotFound: (): BusinessRuleException =>
    new BusinessRuleException('errors.team.memberNotFound', { field: 'memberId' }),
  memberAlreadyInTeam: (): ConflictException =>
    new ConflictException('errors.team.memberAlreadyInTeam', { field: 'memberId' }),
  hasProducts: (): BusinessRuleException => new BusinessRuleException('errors.team.hasProducts'),
} as const;
