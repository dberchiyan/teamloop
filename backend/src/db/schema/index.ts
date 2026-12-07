import * as authSchema from './auth.schema.js';
import * as productSchema from './product.schema.js';
import * as taskSchema from './task.schema.js';
import * as teamSchema from './team.schema.js';

export const dbSchema = {
  ...authSchema,
  ...teamSchema,
  ...productSchema,
  ...taskSchema,
};
