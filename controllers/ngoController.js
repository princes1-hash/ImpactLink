const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const ImpactLog = require('../models/ImpactLog');

exports.getNgoDashboard = async (req, res) => {
    try {
        const ngoId = req.user._id;

    
        const opportunities = await Opportunity.find({ ngo: ngoId }).lean();
        const oppIds = opportunities.map(opp => opp._id);

        
        const allApplications = await Application.find({ opportunity: { $in: oppIds } })
            .populate('applicant', 'name email skills')
            .populate('opportunity', 'title')
            .sort('-createdAt')
            .lean();

        const totalProjects = opportunities.length;
        const pendingApps = allApplications.filter(app => app.status === 'pending');
        const acceptedApps = allApplications.filter(app => app.status === 'accepted');
        
        const uniqueVolunteers = new Set(acceptedApps.map(app => app.applicant._id.toString())).size;

        const projectAnalytics = await Application.aggregate([
            { $match: { opportunity: { $in: oppIds } } },
            { 
                $group: { 
                    _id: "$opportunity", 
                    totalApplications: { $sum: 1 },
                    acceptedCount: { 
                        $sum: { $cond: [{ $eq: ["$status", "accepted"] }, 1, 0] } 
                    }
                } 
            },
            { 
                $lookup: { 
                    from: 'opportunities', 
                    localField: '_id', 
                    foreignField: '_id', 
                    as: 'projectData' 
                } 
            },
            { $unwind: "$projectData" },
            { 
                $project: { 
                    title: "$projectData.title", 
                    status: "$projectData.status",
                    totalApplications: 1, 
                    acceptedCount: 1 
                } 
            },
            { $sort: { totalApplications: -1 } },
            { $limit: 4 } 
        ]);

        res.render('NGOD', {
            title: 'NGO Dashboard | ImpactLink',
            user: req.user,
            stats: {
                totalProjects,
                totalVolunteers: uniqueVolunteers,
                pendingCount: pendingApps.length,
                acceptedCount: acceptedApps.length
            },
            recentApplications: allApplications.slice(0, 5), 
            activeProjects: opportunities.filter(opp => opp.status === 'open').slice(0, 3),
            projectAnalytics
        });

    } catch (err) {
        console.error('NGO Dashboard Error:', err);
        req.flash('error_msg', 'Could not load dashboard data.');
        res.redirect('/');
    }
};