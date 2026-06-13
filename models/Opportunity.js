const mongoose = require('mongoose');

const opportunitySchema = new mongoose.Schema({
    ngo: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    title: { 
        type: String, 
        required: [true, 'Please add a title'],
        trim: true,
        maxlength: [100, 'Title cannot be more than 100 characters']
    },
    description: { 
        type: String, 
        required: [true, 'Please add a description']
    },
    category: { 
        type: String, 
        required: [true, 'Please select a category'] 
    },
    skillsRequired: { 
        type: [String],
        required: [true, 'Please add at least one skill']
    },
    locationType: { 
        type: String, 
        enum: ['remote', 'on-site', 'hybrid'], 
        default: 'remote' 
    },
    location: { 
        type: String,
        required: function() { return this.locationType !== 'remote'; }
    },
    startDate: { type: Date },
    endDate: { type: Date },
    hoursPerWeek: { 
        type: Number,
        min: [1, 'Must require at least 1 hour'],
        max: [40, 'Cannot exceed 40 hours']
    },
    imageUrl: {
        type: String
    },
    status: { 
        type: String, 
        enum: ['draft', 'open', 'closed'], 
        default: 'draft' 
    }
}, { timestamps: true });

module.exports = mongoose.model('Opportunity', opportunitySchema);