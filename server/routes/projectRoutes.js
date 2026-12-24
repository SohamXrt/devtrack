const express = require('express');
const projectController = require('../controllers/projectController');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { projectSchema, projectUpdateSchema } = require('../validators/project');
const { z } = require('../validators/common');

const router = express.Router();
const idSchema = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid project id') });
router.use(protect);
router.route('/')
  .get(projectController.listProjects)
  .post(validate(projectSchema), projectController.createProject);
router.route('/:id')
  .get(validate(idSchema, 'params'), projectController.getProject)
  .patch(validate(idSchema, 'params'), validate(projectUpdateSchema), projectController.updateProject)
  .delete(validate(idSchema, 'params'), projectController.deleteProject);

module.exports = router;
