const express = require('express');
const router = express.Router();
const { 
    getAdminDashboard, 
    verifyNgo, 
    toggleUserStatus, 
    removeProject 
} = require('../controllers/adminController');
const { protect, authorize } = require('../middlewares/authmiddleware');

router.use(protect);
router.use(authorize('admin'));

router.get('/dashboard', getAdminDashboard);

router.post('/ngo/:id/verify', verifyNgo);
router.post('/users/:id/toggle-status', toggleUserStatus);
router.post('/projects/:id/remove', removeProject);

module.exports = router;
