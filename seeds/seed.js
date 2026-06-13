
const mongoose = require('mongoose');
const User = require('../models/User');
const Opportunity = require('../models/Opportunity');
const Volunteer = require('../models/Volunteer');
const NGO = require('../models/NGO');
const Application = require('../models/Application');
const ImpactLog = require('../models/ImpactLog');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/impactlink';

const categories = ['Education','Healthcare','Environment','Rural Development','Women Empowerment','Disability Inclusion','Animal Welfare'];
const skillsPool = ['Teaching','Web Development','App Development','Graphic Design','UI/UX','Content Writing','Social Media','Data Analysis','Fundraising','Event Management'];
const locations = ['Mumbai','Delhi','Bengaluru','Kolkata','Chennai','Pune','Hyderabad','Remote'];

function rand(arr) { return arr[Math.floor(Math.random()*arr.length)]; }
function sample(arr, n){
    const res = [];
    const copy = [...arr];
    for(let i=0;i<n && copy.length;i++){
        const idx = Math.floor(Math.random()*copy.length);
        res.push(copy.splice(idx,1)[0]);
    }
    return res;
}

async function seed() {
    await mongoose.connect(MONGO_URI)
        .then(() => console.log('Connected to MongoDB for seeding'))
        .catch(err => { console.error('Seed DB connect error', err); process.exit(1); });

    try {
        
        await Promise.all([
            User.deleteMany({}),
            Opportunity.deleteMany({}),
            Volunteer.deleteMany({}),
            NGO.deleteMany({}),
            Application.deleteMany({}),
            ImpactLog.deleteMany({})
        ]);
        console.log('Cleared existing collections');

        
        const admin = await User.create({ role: 'admin', email: 'admin@impactlink.test', password: 'Admin123!', name: 'Admin' });

       
        const ngoUsers = [];
        for(let i=1;i<=6;i++){
            const u = await User.create({ role: 'ngo', email: `ngo${i}@impactlink.test`, password: 'NgoPass123', organizationName: `Good NGO ${i}`, verificationStatus: 'verified' });
            ngoUsers.push(u);
            await NGO.create({ userId: u._id, name: `Good NGO ${i}`, registrationNumber: `REG${1000+i}`, description: `We work on ${rand(categories)} issues.`, website: `https://goodngo${i}.org`, location: rand(locations), causeArea: rand(categories), verified: true });
        }

        const volunteerUsers = [];
        for(let i=1;i<=10;i++){
            const u = await User.create({ role: 'volunteer', email: `vol${i}@impactlink.test`, password: 'VolPass123', name: `Volunteer ${i}`, skills: sample(skillsPool, 3), interests: sample(categories, 2) });
            volunteerUsers.push(u);
            await Volunteer.create({ userId: u._id, college: `College ${i}`, year: '3rd', department: 'Social Work', skills: u.skills, causeInterests: u.interests, availability: Math.floor(Math.random()*10)+2, location: rand(locations) });
        }

        const opps = [];
        for(let i=1;i<=60;i++){
            const ngo = rand(ngoUsers);
            const locationType = Math.random() < 0.4 ? 'remote' : Math.random() < 0.7 ? 'hybrid' : 'on-site';
            const location = locationType === 'remote' ? '' : rand(locations);
            const skills = sample(skillsPool, Math.floor(Math.random()*4)+1);
            const category = rand(categories);
            const hours = [2,4,6,8,10,12,15][Math.floor(Math.random()*7)];
            const start = new Date();
            const end = new Date(Date.now() + (7 + Math.floor(Math.random()*60)) * 24*60*60*1000);
            const imageUrl = `https://picsum.photos/seed/opportunity${i}/1000/600`;
            const opp = await Opportunity.create({ ngo: ngo._id, title: `${category} Opportunity ${i}`, description: `Join ${ngo.organizationName} to support ${category.toLowerCase()} activities. Help with ${skills.join(', ')}.`, category, skillsRequired: skills, locationType, location, startDate: start, endDate: end, hoursPerWeek: hours, status: 'open', imageUrl });
            opps.push(opp);
        }

        for(let v of volunteerUsers){
            const picks = sample(opps, 3);
            for(let p of picks){
                await Application.create({ applicant: v._id, opportunity: p._id, coverLetter: `I'd like to contribute to ${p.title}` });
            }
        }

        console.log('Seeding completed successfully');
        process.exit(0);

    } catch (err) {
        console.error('Seeding error', err);
        process.exit(1);
    }
}

seed();
