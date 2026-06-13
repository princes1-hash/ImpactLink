const Opportunity = require('../models/Opportunity');

const parseSkills = (skillsString) => {
    return skillsString.split(',').map(skill => skill.trim()).filter(skill => skill !== '');
};

exports.renderCreateForm = (req, res) => {
    res.render('ngo/project-form', {
        title: 'Post New Opportunity | ImpactLink',
        user: req.user,
        project: null 
    });
};


exports.createProject = async (req, res) => {
    try {
        req.body.ngo = req.user.id;
        req.body.skillsRequired = parseSkills(req.body.skillsRequired);

        await Opportunity.create(req.body);

        req.flash('success_msg', 'Project saved successfully.');
        res.redirect('/ngo/dashboard');
    } catch (err) {
        console.error(err);
        req.flash('error_msg', 'Validation failed. Please check your inputs.');
        res.redirect('/ngo/projects/new');
    }
};

exports.renderEditForm = async (req, res) => {
    try {
        const project = await Opportunity.findById(req.params.id);

        if (!project) {
            req.flash('error_msg', 'Project not found');
            return res.redirect('/ngo/dashboard');
        }

        if (project.ngo.toString() !== req.user.id) {
            req.flash('error_msg', 'Not authorized to edit this project');
            return res.redirect('/ngo/dashboard');
        }

        res.render('ngo/project-form', {
            title: 'Edit Opportunity | ImpactLink',
            user: req.user,
            project
        });
    } catch (err) {
        console.error(err);
        res.redirect('/ngo/dashboard');
    }
};


exports.updateProject = async (req, res) => {
    try {
        let project = await Opportunity.findById(req.params.id);

        if (!project || project.ngo.toString() !== req.user.id) {
            req.flash('error_msg', 'Not authorized');
            return res.redirect('/ngo/dashboard');
        }

        req.body.skillsRequired = parseSkills(req.body.skillsRequired);

        project = await Opportunity.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        });

        req.flash('success_msg', 'Project updated successfully.');
        res.redirect('/ngo/dashboard');
    } catch (err) {
        console.error(err);
        req.flash('error_msg', 'Failed to update project.');
        res.redirect(`/ngo/projects/${req.params.id}/edit`);
    }
};


exports.deleteProject = async (req, res) => {
    try {
        const project = await Opportunity.findById(req.params.id);

        if (!project || project.ngo.toString() !== req.user.id) {
            req.flash('error_msg', 'Not authorized to delete this project');
            return res.redirect('/ngo/dashboard');
        }

        await project.deleteOne();
        req.flash('success_msg', 'Project deleted successfully.');
        res.redirect('/ngo/dashboard');
    } catch (err) {
        console.error(err);
        req.flash('error_msg', 'Failed to delete project.');
        res.redirect('/ngo/dashboard');
    }
};