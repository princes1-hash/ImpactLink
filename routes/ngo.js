const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/authmiddleware');
const { getNgoDashboard } = require('../controllers/ngoController');
const { 
    renderCreateForm, 
    createProject, 
    renderEditForm, 
    updateProject, 
    deleteProject 
} = require('../controllers/projectController');

router.use(protect);
router.use(authorize('ngo'));

router.get('/dashboard', getNgoDashboard);

router.get('/projects/new', renderCreateForm);
router.post('/projects', createProject);
router.get('/projects/:id/edit', renderEditForm);
router.post('/projects/:id', updateProject);
router.post('/projects/:id/delete', deleteProject);

module.exports = router;
