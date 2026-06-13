const ImpactLog = require('../models/ImpactLog');
const User = require('../models/User');
const Opportunity = require('../models/Opportunity');

exports.logImpact = async (req, res) => {
    try {
        const { opportunityId, hours, tasks, beneficiaries } = req.body;
        
        const opportunity = await Opportunity.findById(opportunityId);
        if (!opportunity) {
            req.flash('error_msg', 'Opportunity not found.');
            return res.redirect('back');
        }

        const tasksArray = tasks.split(',').map(task => task.trim());

        await ImpactLog.create({
            volunteer: req.user._id,
            opportunity: opportunityId,
            ngo: opportunity.ngo,
            hours: Number(hours),
            tasksCompleted: tasksArray,
            beneficiariesReached: Number(beneficiaries) || 0
        });

        req.flash('success_msg', 'Impact logged! Waiting for NGO verification.');
        res.redirect('/volunteer/dashboard');
    } catch (err) {
        console.error(err);
        req.flash('error_msg', 'Failed to log impact.');
        res.redirect('back');
    }
};


exports.verifyLog = async (req, res) => {
    try {
        const { logId } = req.params;
        const { status } = req.body; 

        const log = await ImpactLog.findById(logId).populate('volunteer');

        if (!log || log.ngo.toString() !== req.user._id.toString()) {
            req.flash('error_msg', 'Not authorized to verify this log.');
            return res.redirect('back');
        }

        if (log.status !== 'pending') {
            req.flash('error_msg', 'This log has already been processed.');
            return res.redirect('back');
        }

        log.status = status;
        
        if (status === 'verified') {
            log.verifiedAt = Date.now();
            
            const volunteer = log.volunteer;
            volunteer.impactScore = (volunteer.impactScore || 0) + log.impactScoreEarned;
            volunteer.volunteerHours = (volunteer.volunteerHours || 0) + log.hours;
        
            volunteer.badges = volunteer.badges || [];
            
            if (volunteer.volunteerHours >= 100 && !volunteer.badges.some(b => b.name === 'Century Club')) {
                volunteer.badges.push({ name: 'Century Club', icon: 'ph-trophy', color: 'purple' });
            }
            if (volunteer.impactScore >= 1000 && !volunteer.badges.some(b => b.name === 'Impact Champion')) {
                volunteer.badges.push({ name: 'Impact Champion', icon: 'ph-star', color: 'amber' });
            }

            await volunteer.save();
        }

        await log.save();
        req.flash('success_msg', `Impact log ${status}.`);
        res.redirect('/ngo/dashboard');
    } catch (err) {
        console.error(err);
        res.redirect('back');
    }
};

exports.getLeaderboard = async (req, res) => {
    try {
        
        const leaderboard = await ImpactLog.aggregate([
            { $match: { status: 'verified' } },
            { 
                $group: { 
                    _id: "$volunteer",
                    totalHours: { $sum: "$hours" },
                    totalImpact: { $sum: "$impactScoreEarned" },
                    projectsCompleted: { $addToSet: "$opportunity" } 
                } 
            },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'volunteerDetails'
                }
            },
            { $unwind: "$volunteerDetails" },
            {
                $project: {
                    name: "$volunteerDetails.name",
                    avatarUrl: "$volunteerDetails.avatarUrl",
                    badges: "$volunteerDetails.badges",
                    totalHours: 1,
                    totalImpact: 1,
                    uniqueProjectsCount: { $size: "$projectsCompleted" }
                }
            },
            { $sort: { totalImpact: -1 } },
            { $limit: 25 } 
        ]);

        res.render('leaderboard', {
            title: 'Global Leaderboard | ImpactLink',
            user: req.user,
            leaderboard
        });

    } catch (err) {
        console.error(err);
        req.flash('error_msg', 'Could not load leaderboard.');
        res.redirect('back');
    }
};