const { z } = require('./common');

const projectSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(1000).optional().default(''),
  color: z.enum(['violet', 'blue', 'emerald', 'amber', 'rose']).optional(),
  status: z.enum(['active', 'completed', 'archived']).optional(),
  dueDate: z.string().datetime({ offset: true }).nullable().optional(),
});

const projectUpdateSchema = projectSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'Provide at least one field to update'
);

module.exports = { projectSchema, projectUpdateSchema };
