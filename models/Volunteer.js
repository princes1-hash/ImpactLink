const mongoose = require('mongoose');

const volunteerSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  college: {
    type: String,
    required: true,
  },
  year: {
    type: String,
  },
  department: {
    type: String,
  },
  skills: [{
    type: String,
    enum: ['Teaching', 'Web Development', 'App Development', 'Graphic Design', 'UI/UX', 'Content Writing', 'Social Media', 'Data Analysis', 'Fundraising', 'Event Management'],
  }],
  causeInterests: [{
    type: String,
    enum: ['Education', 'Healthcare', 'Environment', 'Rural Development', 'Women Empowerment', 'Disability Inclusion', 'Animal Welfare'],
  }],
  availability: {
    type: Number, 
    default: 0,
  },
  location: {
    type: String,
  },
  impactScore: {
    type: Number,
    default: 0,
  },
  badges: [{
    type: String,
    enum: ['Beginner Volunteer', 'Community Helper', 'Impact Maker', 'Social Champion', 'NSS Leader'],
  }],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Volunteer', volunteerSchema);



