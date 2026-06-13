const mongoose = require('mongoose');
const User = require('../models/User');
const Opportunity = require('../models/Opportunity');
const ImpactLog = require('../models/ImpactLog');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/impactlink';

function rand(arr){ return arr[Math.floor(Math.random()*arr.length)]; }

async function run(){
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  try{
    const volunteers = await User.find({ role: 'volunteer' }).limit(8);
    const opportunities = await Opportunity.find({ status: 'open' }).limit(20);

    if(!volunteers.length || !opportunities.length){
      console.log('No volunteers or opportunities found. Seed data first.');
      process.exit(0);
    }

    const created = [];
    for(let i=0;i<volunteers.length;i++){
      const v = volunteers[i];
      
      const count = 2 + Math.floor(Math.random()*3);
      for(let j=0;j<count;j++){
        const opp = rand(opportunities);
        const hours = [5,8,12,20,3,10][Math.floor(Math.random()*6)];
        const beneficiaries = Math.floor(Math.random()*200)+5;
        const tasks = [`Delivered ${Math.max(1, Math.floor(hours/2))} tasks`, 'Coached community team'];

        const log = await ImpactLog.create({
          volunteer: v._id,
          opportunity: opp._id,
          ngo: opp.ngo,
          hours,
          tasksCompleted: tasks,
          beneficiariesReached: beneficiaries,
          status: 'verified'
        });
        created.push(log);
      }
    }

    console.log('Created demo ImpactLog entries:', created.length);
    process.exit(0);
  }catch(err){
    console.error(err);
    process.exit(1);
  }
}

run();
