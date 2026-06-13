const express = require('express');
const router = express.Router();
const { applyForOpportunity, withdrawApplication } = require('../controllers/applicationController');
const { protect, authorize } = require('../middlewares/authmiddleware');

router.use(protect);
router.use(authorize('volunteer'));

router.post('/apply/:opportunityId', applyForOpportunity);
router.post('/:applicationId/withdraw', withdrawApplication);

module.exports = router;
