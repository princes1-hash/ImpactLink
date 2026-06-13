const User = require('../models/User');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const ImpactLog = require('../models/ImpactLog');


exports.getAdminDashboard = async (req, res) => {
    try {
        
        const [
            volunteersCount,
            ngosCount,
            pendingNgos,
            projectsCount,
            activeProjects,
            applicationsCount,
            totalImpactHours
        ] = await Promise.all([
            User.countDocuments({ role: 'volunteer' }),
            User.countDocuments({ role: 'ngo' }),
            User.find({ role: 'ngo', verificationStatus: 'pending' }).sort('-createdAt').lean(),
            Opportunity.countDocuments(),
            Opportunity.find().populate('ngo', 'organizationName').sort('-createdAt').limit(10).lean(),
            Application.countDocuments(),
            ImpactLog.aggregate([
                { $match: { status: 'verified' } },
                { $group: { _id: null, total: { $sum: "$hours" } } }
            ])
        ]);

        const totalHours = totalImpactHours.length > 0 ? totalImpactHours[0].total : 0;

        res.render('dashboard', {
            title: 'Admin Control Center | ImpactLink',
            user: req.user,
            stats: {
                volunteers: volunteersCount,
                ngos: ngosCount,
                projects: projectsCount,
                applications: applicationsCount,
                hours: totalHours
            },
            pendingNgos,
            recentProjects: activeProjects
        });
    } catch (err) {
        console.error('Admin Dashboard Error:', err);
        req.flash('error_msg', 'Failed to load admin dashboard.');
        res.redirect('/');
    }
};


exports.verifyNgo = async (req, res) => {
    try {
        const { id } = req.params;
        const { action } = req.body; 

        const status = action === 'approve' ? 'verified' : 'rejected';
        
        await User.findByIdAndUpdate(id, { verificationStatus: status });
        
        req.flash('success_msg', `NGO has been ${status}.`);
        res.redirect('/admin/dashboard');
    } catch (err) {
        console.error(err);
        req.flash('error_msg', 'Failed to update NGO status.');
        res.redirect('/admin/dashboard');
    }
};


exports.toggleUserStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findById(id);

        if (!user) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('back');
        }

       
        user.status = user.status === 'suspended' ? 'active' : 'suspended';
        await user.save();

        req.flash('success_msg', `User account is now ${user.status}.`);
        res.redirect('back');
    } catch (err) {
        console.error(err);
        req.flash('error_msg', 'Failed to update user status.');
        res.redirect('back');
    }
};


exports.removeProject = async (req, res) => {
    try {
        const { id } = req.params;
        
        
        await Opportunity.findByIdAndDelete(id);
        await Application.deleteMany({ opportunity: id });

        req.flash('success_msg', 'Project removed for Terms of Service violation.');
        res.redirect('/admin/dashboard');
    } catch (err) {
        console.error(err);
        req.flash('error_msg', 'Failed to remove project.');
        res.redirect('/admin/dashboard');
    }
};