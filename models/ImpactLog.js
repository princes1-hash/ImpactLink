const mongoose = require('mongoose');

const impactLogSchema = new mongoose.Schema({
    volunteer: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    opportunity: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Opportunity', 
        required: true 
    },
    ngo: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    hours: { 
        type: Number, 
        required: [true, 'Please log your hours'],
        min: 0.5 
    },
    tasksCompleted: { 
        type: [String],
        required: true
    },
    beneficiariesReached: { 
        type: Number, 
        default: 0 
    },
    status: { 
        type: String, 
        enum: ['pending', 'verified', 'rejected'], 
        default: 'pending' 
    },
    impactScoreEarned: {
        type: Number,
        default: 0
    },
    verifiedAt: { type: Date }
}, { timestamps: true });

impactLogSchema.pre('save', function() {
    if (this.isModified('hours') || this.isModified('beneficiariesReached')) {
        this.impactScoreEarned = Math.round((this.hours * 10) + (this.beneficiariesReached * 2));
    }
});

module.exports = mongoose.model('ImpactLog', impactLogSchema);