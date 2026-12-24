const express = require('express');
const taskController = require('../controllers/taskController');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { taskSchema, taskUpdateSchema } = require('../validators/task');
const { z } = require('../validators/common');

const router = express.Router();
const idSchema = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid task id') });
router.use(protect);
router.route('/')
  .get(taskController.listTasks)
  .post(validate(taskSchema), taskController.createTask);
router.route('/:id')
  .patch(validate(idSchema, 'params'), validate(taskUpdateSchema), taskController.updateTask)
  .delete(validate(idSchema, 'params'), taskController.deleteTask);

module.exports = router;
