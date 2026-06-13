const Opportunity = require('../models/Opportunity');
const User = require('../models/User');

const DEFAULT_IMAGES = [
    'https://images.unsplash.com/photo-1509099836639-18ba72d9c3d6?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1495567720989-cebdbdd97913?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1518779578993-ec3579fee39f?auto=format&fit=crop&w=1200&q=80'
];

exports.getDiscoverOpportunities = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = 9;
        const skip = (page - 1) * limit;

        let query = { status: 'open' };
        
        if (req.query.q) {
            query.$or = [
                { title: { $regex: req.query.q, $options: 'i' } },
                { description: { $regex: req.query.q, $options: 'i' } }
            ];
        }
        
        if (req.query.cause) query.category = req.query.cause;
        if (req.query.location) query.location = { $regex: req.query.location, $options: 'i' };

        let opportunities = await Opportunity.find(query)
            .skip(skip)
            .limit(limit)
            .lean()
            .catch(err => []);
        opportunities = opportunities.map((opp, idx) => {
            if (!opp.imageUrl || opp.imageUrl.trim() === '') {
                opp.imageUrl = DEFAULT_IMAGES[idx % DEFAULT_IMAGES.length];
            }
            return opp;
        });

        const total = await Opportunity.countDocuments(query).catch(err => 0);
        const totalPages = Math.ceil(total / limit) || 1;

        res.render('discover', {
            title: 'Discover Opportunities | ImpactLink',
            opportunities: opportunities || [],
            currentPage: page,
            totalPages,
            totalOpportunities: total,
            query: req.query
        });

    } catch (err) {
        console.error('Discover Error:', err);
        req.flash('error_msg', 'Failed to load opportunities. Please try again.');
        res.redirect('/');
    }
};


exports.getOpportunityById = async (req, res) => {
    try {
        const opportunity = await Opportunity.findById(req.params.id)
            .populate('ngo', 'organizationName email verificationStatus');

        if (!opportunity) {
            req.flash('error_msg', 'Opportunity not found');
            return res.redirect('/opportunities');
        }

      
        if (!opportunity.imageUrl || opportunity.imageUrl.trim() === '') {
          
            const hash = opportunity._id.toString().split('').reduce((a,c)=>a+ c.charCodeAt(0),0);
            opportunity.imageUrl = DEFAULT_IMAGES[hash % DEFAULT_IMAGES.length];
        }

        res.render('opportunity-details', {
            title: opportunity.title,
            opportunity,
            user: req.user
        });

    } catch (err) {
        console.error(err);
        req.flash('error_msg', 'Failed to load opportunity');
        res.redirect('/opportunities');
    }
};


exports.createOpportunity = async (req, res) => {
    try {
        const opportunity = await Opportunity.create({
            ...req.body,
            ngo: req.user._id,
            status: 'open'
        });

        req.flash('success_msg', 'Opportunity created successfully');

        res.redirect(`/opportunities/${opportunity._id}`);

    } catch (err) {
        console.error(err);
        req.flash('error_msg', 'Failed to create opportunity');
        res.redirect('/ngo/dashboard');
    }
};


exports.getRecommendedOpportunities = async (req, res) => {
    try {
        const userSkills = (req.user.skills || []).map(skill =>
            skill.toLowerCase()
        );

        const opportunities = await Opportunity.find({
            status: 'open'
        })
        .populate('ngo', 'organizationName verificationStatus')
        .lean();

        const scored = opportunities.map(opp => {

            const oppSkills = (opp.skillsRequired || []).map(skill =>
                skill.toLowerCase()
            );

            const matchedSkills = oppSkills.filter(skill =>
                userSkills.includes(skill)
            );

            const score =
                oppSkills.length === 0
                    ? 0
                    : Math.round(
                        (matchedSkills.length / oppSkills.length) * 100
                    );

            return {
                ...opp,
                matchPercentage: score
            };
        });

        scored.sort(
            (a, b) => b.matchPercentage - a.matchPercentage
        );

        res.render('recommended-opportunities', {
            title: 'Recommended Opportunities',
            opportunities: scored.slice(0, 20),
            user: req.user
        });

    } catch (err) {
        console.error(err);
        req.flash('error_msg', 'Failed to load recommendations');
        res.redirect('/opportunities');
    }
};


exports.updateOpportunity = async (req, res) => {
    try {

        let opportunity = await Opportunity.findById(
            req.params.id
        );

        if (!opportunity) {
            req.flash('error_msg', 'Opportunity not found');
            return res.redirect('/ngo/dashboard');
        }

        if (
            opportunity.ngo.toString() !==
            req.user._id.toString()
        ) {
            req.flash(
                'error_msg',
                'Not authorized to update this opportunity'
            );
            return res.redirect('/ngo/dashboard');
        }

        opportunity = await Opportunity.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        req.flash(
            'success_msg',
            'Opportunity updated successfully'
        );

        res.redirect(`/opportunities/${opportunity._id}`);

    } catch (err) {
        console.error(err);
        req.flash('error_msg', 'Failed to update opportunity');
        res.redirect('/ngo/dashboard');
    }
};

exports.deleteOpportunity = async (req, res) => {
    try {

        const opportunity = await Opportunity.findById(
            req.params.id
        );

        if (!opportunity) {
            req.flash('error_msg', 'Opportunity not found');
            return res.redirect('/ngo/dashboard');
        }

        if (
            opportunity.ngo.toString() !==
            req.user._id.toString()
        ) {
            req.flash(
                'error_msg',
                'Not authorized to delete this opportunity'
            );
            return res.redirect('/ngo/dashboard');
        }

        await Opportunity.findByIdAndDelete(
            req.params.id
        );

        req.flash(
            'success_msg',
            'Opportunity deleted successfully'
        );

        res.redirect('/ngo/dashboard');

    } catch (err) {
        console.error(err);
        req.flash('error_msg', 'Failed to delete opportunity');
        res.redirect('/ngo/dashboard');
    }
};