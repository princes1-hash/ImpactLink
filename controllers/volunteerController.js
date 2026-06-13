const User = require('../models/User');
const Application = require('../models/Application');
const Opportunity = require('../models/Opportunity');
const ImpactLog = require('../models/ImpactLog');

const { calculateMatchScore } = require('../services/matchEngine');

exports.getVolunteerDashboard = async (req, res) => {
    try {
        const userId = req.user._id;
        const volunteer = req.user; 

        const [
            user,
            applications,
            savedOpportunities,
            impactLogs,
            candidateOpps 
        ] = await Promise.all([
            User.findById(userId).lean(),
            
            Application.find({ applicant: userId })
                .populate('opportunity')
                .sort('-createdAt')
                .lean(),
            
            Opportunity.find({ _id: { $in: req.user.savedOpportunities || [] } })
                .limit(2)
                .lean(),
                
            ImpactLog.find({ volunteer: userId })
                .populate('opportunity')
                .sort('-date')
                .limit(4)
                .lean(),

            Opportunity.find({
                status: 'open',
                hoursPerWeek: { $lte: (volunteer.availableHoursPerWeek || 40) + 10 }
            })
            .populate('ngo', 'organizationName verificationStatus')
            .lean()
        ]);

      
        const totalApplications = applications.length;
        const acceptedOpportunities = applications.filter(app => app.status === 'accepted').length;
        
     
        const scoredOpps = candidateOpps.map(opp => {
            opp.matchScore = calculateMatchScore(volunteer, opp);
            return opp;
        });

        const recommendedOpps = scoredOpps
            .filter(opp => opp.matchScore >= 40)
            .sort((a, b) => b.matchScore - a.matchScore)
            .slice(0, 3);

        res.render('volunteerD', {
            title: 'Volunteer Dashboard | ImpactLink',
            user,
            stats: {
                impactScore: user.impactScore || 85, 
                hours: user.volunteerHours || 164.5,
                totalApplications,
                acceptedOpportunities,
                savedCount: user.savedOpportunities?.length || 0
            },
            recentApplications: applications.slice(0, 3),
            savedOpportunities,
            recommendedOpps, 
            timeline: impactLogs,
            badges: user.badges || [
                { name: 'Eco-Warrior', icon: 'ph-tree', color: 'emerald' },
                { name: 'Code for Good', icon: 'ph-hand-heart', color: 'blue' }
            ]
        });

    } catch (err) {
        console.error('Dashboard Error:', err);
        req.flash('error_msg', 'Could not load dashboard data.');
        res.redirect('/');
    }
};


exports.updateSkills = async (req, res) => {
    try {
        const skillsString = req.body.skills || '';
        const skills = skillsString.split(',').map(s => s.trim()).filter(s => s !== '');

        await User.findByIdAndUpdate(req.user._id, { $set: { skills } });

        req.flash('success_msg', 'Skills updated successfully');
        res.redirect('/volunteer/dashboard');
    } catch (err) {
        console.error('Update skills error:', err);
        req.flash('error_msg', 'Failed to update skills');
        res.redirect('/volunteer/dashboard');
    }
};

exports.updateSkillsAjax = async (req, res) => {
    try {
        const skillsString = req.body.skills || '';
        const skills = typeof skillsString === 'string'
            ? skillsString.split(',').map(s => s.trim()).filter(s => s !== '')
            : Array.isArray(skillsString) ? skillsString.map(s => s.trim()).filter(s=>s): [];

        const updated = await User.findByIdAndUpdate(req.user._id, { $set: { skills } }, { new: true }).lean();
        return res.json({ success: true, skills: updated.skills || [] });
    } catch (err) {
        console.error('Update skills (AJAX) error:', err);
        return res.status(500).json({ success: false, message: 'Failed to update skills' });
    }
};