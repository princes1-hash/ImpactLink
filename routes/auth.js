const express = require('express');
const router = express.Router();
const { 
    renderLogin, 
    renderRegister, 
    register, 
    login, 
    logout, 
    forgotPassword 
} = require('../controllers/authcontroller');
const { renderProfile } = require('../controllers/authcontroller');
const { protect } = require('../middlewares/authmiddleware');

router.get('/login', renderLogin);
router.get('/register', renderRegister);
router.get('/forgot-password', (req, res) => res.render('login', { title: 'Forgot Password | ImpactLink' }));

router.post('/register', register);
router.post('/login', login);
router.get('/logout', logout);
router.post('/forgot-password', forgotPassword);

router.get('/profile', protect, renderProfile);

module.exports = router;
