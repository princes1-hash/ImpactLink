const express = require('express');
const router = express.Router();
const { logImpact, verifyLog, getLeaderboard } = require('../controllers/impactController');
const { protect, authorize, checkUser } = require('../middlewares/authmiddleware');

router.get('/leaderboard', checkUser, getLeaderboard);

router.post('/log', protect, authorize('volunteer'), logImpact);

router.post('/verify/:logId', protect, authorize('ngo'), verifyLog);

module.exports = router;
