const express = require('express');
const router = express.Router();
const { 
    getDiscoverOpportunities, 
    createOpportunity, 
    getRecommendedOpportunities, 
    getOpportunityById, 
    updateOpportunity, 
    deleteOpportunity 
} = require('../controllers/opportunitiesController');
const { protect, authorize, checkUser } = require('../middlewares/authmiddleware');

router.get('/', checkUser, getDiscoverOpportunities);
router.get('/:id', checkUser, getOpportunityById);

router.get('/api/recommended', protect, authorize('volunteer'), getRecommendedOpportunities);

router.post('/', protect, authorize('ngo'), createOpportunity);
router.put('/:id', protect, authorize('ngo'), updateOpportunity);
router.delete('/:id', protect, authorize('ngo'), deleteOpportunity);

module.exports = router;
