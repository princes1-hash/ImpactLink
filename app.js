
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const session = require('express-session');
const flash = require('connect-flash');
const cookieParser = require('cookie-parser');


const app = express();


mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/impactlink')
    .then(() => console.log('MongoDB Connected'))
    .catch(err => {
       
        console.warn('Continuing without DB connection — some features will be limited.');
    });

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(cookieParser()); 

app.use(session({
    secret: process.env.SESSION_SECRET || 'impactlink_super_secret_key',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60 * 24 
}}));

app.use(flash());

app.use((req, res, next) => {
    res.locals.currentUser = req.session.user || null;
    res.locals.success_msg = req.flash('success_msg');
    res.locals.error_msg = req.flash('error_msg');
    res.locals.error = req.flash('error');
    next();
});

const authRoutes = require('./routes/auth');
const volunteerRoutes = require('./routes/volunteers');
const ngoRoutes = require('./routes/ngo');
const opportunityRoutes = require('./routes/opportunities');
const applicationRoutes = require('./routes/applications');
const impactRoutes = require('./routes/impact');
const adminRoutes = require('./routes/admin');


app.use('/', authRoutes);                    // /login, /register, /logout
app.use('/volunteer', volunteerRoutes);       // /volunteer/dashboard
app.use('/ngo', ngoRoutes);                   // /ngo/dashboard, /ngo/projects/...
app.use('/opportunities', opportunityRoutes); // /opportunities, /opportunities/:id
app.use('/applications', applicationRoutes);  // /applications/apply/:id
app.use('/impact', impactRoutes);             // /impact/leaderboard, /impact/log
app.use('/admin', adminRoutes);               // /admin/dashboard


app.get('/', (req, res) => {

    if (req.session && req.session.user) {
        const role = req.session.user.role;
        if (role === 'volunteer') return res.redirect('/volunteer/dashboard');
        if (role === 'ngo') return res.redirect('/ngo/dashboard');
        if (role === 'admin') return res.redirect('/admin/dashboard');
    }
    res.render('home', { title: 'Start your impact journey | ImpactLink' });
});


app.use((req, res, next) => {
    const error = new Error('Page Not Found');
    error.status = 404;
    next(error);
});

app.use((err, req, res, next) => {
    const status = err.status || 500;

    if (process.env.NODE_ENV !== 'production') {
        console.error(err.stack);
    }

    res.status(status);

    if (req.xhr || (req.headers.accept && req.headers.accept.indexOf('json') > -1)) {
        return res.json({ error: err.message });
    }

    try {
        res.render('error', {
            title: `Error ${status}`,
            message: err.message,
            status,
            error: process.env.NODE_ENV !== 'production' ? err : {}
        });
    } catch (renderErr) {
        res.send(`<h1>Error ${status}</h1><p>${err.message}</p>`);
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(` ImpactLink Server running on http://localhost:${PORT}`);
});
