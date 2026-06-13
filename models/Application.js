const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
    applicant: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    opportunity: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Opportunity', 
        required: true 
    },
    status: { 
        type: String, 
        enum: ['pending', 'shortlisted', 'accepted', 'rejected', 'withdrawn'], 
        default: 'pending' 
    },
    coverLetter: { 
        type: String,
        trim: true,
        maxlength: 1000
    },
    reviewedAt: {
        type: Date
    }
}, { timestamps: true });

applicationSchema.index({ applicant: 1, opportunity: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);