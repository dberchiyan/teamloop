import { BusinessRuleException } from '#common/exception/api-exception.js';

/** CORE-24: Task module domain error factory. */
export const TaskError = {
  assigneeNotInTeam: (): BusinessRuleException =>
    new BusinessRuleException('errors.task.assigneeNotInTeam', { field: 'assigneeId' }),
  boardLimitReached: (): BusinessRuleException => new BusinessRuleException('errors.task.boardLimitReached'),
  commentLimitReached: (): BusinessRuleException => new BusinessRuleException('errors.task.commentLimitReached'),
  checklistLimitReached: (): BusinessRuleException => new BusinessRuleException('errors.task.checklistLimitReached'),
  parentMustBeStory: (): BusinessRuleException =>
    new BusinessRuleException('errors.task.parentMustBeStory', { field: 'parentId' }),
  storyCannotHaveParent: (): BusinessRuleException =>
    new BusinessRuleException('errors.task.storyCannotHaveParent', { field: 'parentId' }),
  storyHasChildTasks: (): BusinessRuleException =>
    new BusinessRuleException('errors.task.storyHasChildTasks', { field: 'type' }),
} as const;
