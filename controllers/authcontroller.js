
const User = require('../models/User');
const jwt = require('jsonwebtoken');


const sendTokenResponse = (user, statusCode, req, res) => {
    const isRememberMe = req.body.remember === 'on';
    const tokenExp = isRememberMe ? '30d' : '1d';
    const cookieExpDays = isRememberMe ? 30 : 1;

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'fallback_secret', {
        expiresIn: tokenExp
    });

    
    res.cookie('jwt', token, {
        expires: new Date(Date.now() + cookieExpDays * 24 * 60 * 60 * 1000),
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production'
    });

    req.session.user = { id: user._id, role: user.role };
    if (user.role === 'volunteer') return res.redirect('/volunteer/dashboard');
    if (user.role === 'ngo') return res.redirect('/ngo/dashboard');
    if (user.role === 'admin') return res.redirect('/admin/dashboard');

    res.redirect('/');
};

exports.renderLogin = (req, res) => {
    if (req.session && req.session.user) {
        const role = req.session.user.role;
        if (role === 'volunteer') return res.redirect('/volunteer/dashboard');
        if (role === 'ngo') return res.redirect('/ngo/dashboard');
        if (role === 'admin') return res.redirect('/admin/dashboard');
    }
    res.render('login', { title: 'Login | ImpactLink' });
};

exports.renderRegister = (req, res) => {
    if (req.session && req.session.user) {
        const role = req.session.user.role;
        if (role === 'volunteer') return res.redirect('/volunteer/dashboard');
        if (role === 'ngo') return res.redirect('/ngo/dashboard');
    }
    res.render('register', { title: 'Register | ImpactLink' });
};

exports.renderProfile = (req, res) => {
    try {
       
        const user = req.session && req.session.user ? req.user || null : req.user || null;
        if (!user) return res.redirect('/login');

        res.render('profile', {
            title: 'My Profile | ImpactLink',
            user: req.user
        });
    } catch (err) {
        console.error('Render profile error:', err);
        res.redirect('/');
    }
};

exports.register = async (req, res) => {
    try {
        const { role, email, password, name, organizationName } = req.body;
        console.log('Registration Attempt:', { role, email, name, organizationName });

        const userExists = await User.findOne({ email });
        if (userExists) {
            console.log('Email already exists:', email);
            req.flash('error_msg', 'Email is already registered.');
            return res.redirect('/register');
        }

        const userData = { role, email, password };
        if (role === 'volunteer') userData.name = name;
        else if (role === 'ngo') userData.organizationName = organizationName;

        console.log('Creating user with data:', userData);
        const user = await User.create(userData);
        console.log('User created successfully:', user._id);
        sendTokenResponse(user, 201, req, res);

    } catch (err) {
        console.error('Registration Error Details:', {
            message: err.message,
            name: err.name,
            code: err.code,
            stack: err.stack
        });
        req.flash('error_msg', 'An error occurred during registration.');
        res.redirect('/register');
    }
};


exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            req.flash('error_msg', 'Please provide an email and password.');
            return res.redirect('/login');
        }

        const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
        console.log('Login attempt for:', email.toLowerCase(), '| User found:', !!user);
        
        if (!user) {
            console.log('User not found for email:', email.toLowerCase());
            req.flash('error_msg', 'Invalid email or password.');
            return res.redirect('/login');
        }

        console.log('User found, checking password...');
        const isPasswordValid = await user.matchPassword(password);
        console.log('Password match result:', isPasswordValid, 'for email:', email);
        
        if (!isPasswordValid) {
            console.log('Password mismatch for:', email);
            req.flash('error_msg', 'Invalid email or password.');
            return res.redirect('/login');
        }

        console.log('Login successful for:', email);
        sendTokenResponse(user, 200, req, res);

    } catch (err) {
        console.error('Login Error:', err.message, err);
        req.flash('error_msg', 'An error occurred during login.');
        res.redirect('/login');
    }
};


exports.logout = (req, res) => {
    
    res.cookie('jwt', 'none', {
        expires: new Date(Date.now() + 10 * 1000),
        httpOnly: true
    });

 
    req.session.destroy((err) => {
        if (err) console.error('Session destroy error:', err);
        res.redirect('/login');
    });
};


exports.forgotPassword = async (req, res) => {
    try {
        const user = await User.findOne({ email: req.body.email });
        if (!user) {
            req.flash('error_msg', 'No account found with that email address.');
            return res.redirect('/forgot-password');
        }

        const resetToken = user.getResetPasswordToken();
        await user.save({ validateBeforeSave: false });

        const resetUrl = `${req.protocol}://${req.get('host')}/reset-password/${resetToken}`;
        console.log(`[EMAIL MOCK] Password reset link: ${resetUrl}`);
       

        req.flash('success_msg', 'Password reset link has been sent to your email.');
        res.redirect('/login');
    } catch (err) {
        console.error('Forgot Password Error:', err);
        req.flash('error_msg', 'An error occurred. Please try again.');
        res.redirect('/forgot-password');
    }
};
