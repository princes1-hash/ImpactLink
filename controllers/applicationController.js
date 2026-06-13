const Application = require('../models/Application');
const Opportunity = require('../models/Opportunity');
const ImpactLog = require('../models/ImpactLog');

exports.applyForOpportunity = async (req, res) => {
    try {
        const { opportunityId } = req.params;
        const userId = req.user._id;

        
        const opportunity = await Opportunity.findById(opportunityId);
        if (!opportunity || opportunity.status !== 'open') {
            req.flash('error_msg', 'This opportunity is no longer accepting applications.');
            return res.redirect('back');
        }

   
        const existingApp = await Application.findOne({ applicant: userId, opportunity: opportunityId });
        if (existingApp) {
            req.flash('error_msg', 'You have already applied to this project.');
            return res.redirect('back');
        }

      
        await Application.create({
            applicant: userId,
            opportunity: opportunityId,
            coverLetter: req.body.coverLetter || ''
        });

        
        try {
            await ImpactLog.create({
                volunteer: userId,
                opportunity: opportunityId,
                ngo: opportunity.ngo,
                hours: 0.5,
                tasksCompleted: ['Applied'],
                beneficiariesReached: 0,
                status: 'verified'
            });
        } catch (logErr) {
            console.error('ImpactLog create error (non-fatal):', logErr);
        }

        req.flash('success_msg', 'Application submitted successfully!');
        res.redirect(`/opportunities/${opportunityId}`);
    } catch (err) {
        console.error(err);
        req.flash('error_msg', 'Something went wrong. Please try again.');
        res.redirect('back');
    }
};


exports.withdrawApplication = async (req, res) => {
    try {
        const application = await Application.findById(req.params.applicationId);

        
        if (!application || application.applicant.toString() !== req.user._id.toString()) {
            req.flash('error_msg', 'Not authorized.');
            return res.redirect('back');
        }

       
        if (['accepted', 'rejected'].includes(application.status)) {
            req.flash('error_msg', 'Cannot withdraw an application that has already been processed.');
            return res.redirect('back');
        }

        application.status = 'withdrawn';
        await application.save();

        req.flash('success_msg', 'Application withdrawn.');
        res.redirect('/volunteer/dashboard');
    } catch (err) {
        console.error(err);
        res.redirect('back');
    }
};



exports.updateApplicationStatus = async (req, res) => {
    try {
        const { status } = req.body; 
        const { applicationId } = req.params;

        if (!['shortlisted', 'accepted', 'rejected'].includes(status)) {
            req.flash('error_msg', 'Invalid status update.');
            return res.redirect('back');
        }

        const application = await Application.findById(applicationId).populate('opportunity');

        if (!application) {
            req.flash('error_msg', 'Application not found.');
            return res.redirect('back');
        }

        if (application.opportunity.ngo.toString() !== req.user._id.toString()) {
            req.flash('error_msg', 'Not authorized to manage this application.');
            return res.redirect('back');
        }

        application.status = status;
        application.reviewedAt = Date.now();
        await application.save();

        if (status === 'accepted') {
            await ImpactLog.create({
                volunteer: application.applicant,
                opportunity: application.opportunity._id,
                type: 'confirmation', 
                actionTitle: 'Application Approved',
                description: `You were accepted into ${application.opportunity.title}. Welcome to the team!`,
                date: Date.now()
            });
        }

        req.flash('success_msg', `Candidate has been marked as ${status}.`);
        res.redirect('back');
    } catch (err) {
        console.error(err);
        req.flash('error_msg', 'Failed to update candidate status.');
        res.redirect('back');
    }
};