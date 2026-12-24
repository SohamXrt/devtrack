const { z, objectId } = require('./common');

const taskSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).optional().default(''),
  status: z.enum(['todo', 'in_progress', 'review', 'done', 'blocked']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  dueDate: z.string().datetime({ offset: true }).nullable().optional(),
  blockedReason: z.string().trim().max(500).optional().default(''),
  tags: z.array(z.string().trim().min(1).max(24)).max(8).optional().default([]),
  project: objectId,
}).superRefine((value, ctx) => {
  if (value.status === 'blocked' && !value.blockedReason?.trim()) {
    ctx.addIssue({ code: 'custom', path: ['blockedReason'], message: 'Add a reason when blocking a task' });
  }
});

const taskUpdateSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(2000).optional(),
  status: z.enum(['todo', 'in_progress', 'review', 'done', 'blocked']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  dueDate: z.string().datetime({ offset: true }).nullable().optional(),
  blockedReason: z.string().trim().max(500).optional(),
  tags: z.array(z.string().trim().min(1).max(24)).max(8).optional(),
}).refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update');

module.exports = { taskSchema, taskUpdateSchema };
