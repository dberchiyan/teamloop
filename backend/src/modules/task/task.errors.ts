import { BusinessRuleException } from '../../common/exception/api-exception.js';

/** CORE-24: Task module domain error factory. */
export const TaskError = {
  assigneeNotInTeam: (): BusinessRuleException =>
    new BusinessRuleException('errors.task.assigneeNotInTeam', { field: 'assigneeId' }),
  boardLimitReached: (): BusinessRuleException => new BusinessRuleException('errors.task.boardLimitReached'),
} as const;
