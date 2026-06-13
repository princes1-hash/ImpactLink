
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
    try {
        if (req.session && req.session.user) {
            const user = await User.findById(req.session.user.id);
            if (user) {
                req.user = user;
                return next();
            }
        }

        const token = req.cookies && req.cookies.jwt;
        if (token && token !== 'none') {
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
            const user = await User.findById(decoded.id);
            if (user) {
                req.user = user;
                req.session.user = { id: user._id, role: user.role };
                return next();
            }
        }

        req.flash('error_msg', 'Please log in to view this resource.');
        return res.redirect('/login');
    } catch (err) {
        console.error('Auth middleware error:', err);
        req.flash('error_msg', 'Session expired. Please log in again.');
        return res.redirect('/login');
    }
};


const authorize = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            req.flash('error_msg', 'Please log in first.');
            return res.redirect('/login');
        }
        if (allowedRoles.includes(req.user.role)) {
            return next();
        }
        req.flash('error_msg', 'You do not have permission to access this page.');
        if (req.user.role === 'volunteer') return res.redirect('/volunteer/dashboard');
        if (req.user.role === 'ngo') return res.redirect('/ngo/dashboard');
        return res.redirect('/');
    };
};


const checkUser = async (req, res, next) => {
    try {
        if (req.session && req.session.user) {
            const user = await User.findById(req.session.user.id);
            if (user) {
                req.user = user;
                res.locals.currentUser = user;
            }
        } else {
            const token = req.cookies && req.cookies.jwt;
            if (token && token !== 'none') {
                const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
                const user = await User.findById(decoded.id);
                if (user) {
                    req.user = user;
                    res.locals.currentUser = user;
                }
            }
        }
    } catch (err) {
    }
    next();
};

const ensureAuthenticated = protect;
const authorizeRoles = authorize;

module.exports = {
    protect,
    authorize,
    checkUser,
    ensureAuthenticated,
    authorizeRoles
};
