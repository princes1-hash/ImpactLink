const express = require('express');
const router = express.Router();
const { getVolunteerDashboard, updateSkills, updateSkillsAjax } = require('../controllers/volunteerController');
const { protect, authorize } = require('../middlewares/authmiddleware');

router.use(protect);
router.use(authorize('volunteer'));

router.get('/dashboard', getVolunteerDashboard);

router.post('/skills', updateSkills);

router.post('/api/skills', updateSkillsAjax);

module.exports = router;
