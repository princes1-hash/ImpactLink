
exports.calculateMatchScore = (volunteer, opportunity) => {
    let totalScore = 0;

    if (opportunity.skillsRequired && opportunity.skillsRequired.length > 0) {
        const userSkills = (volunteer.skills || []).map(s => s.toLowerCase());
        const oppSkills = opportunity.skillsRequired.map(s => s.toLowerCase());
        
        const matchCount = oppSkills.filter(skill => userSkills.includes(skill)).length;
        const skillScore = (matchCount / oppSkills.length) * 40;
        totalScore += skillScore;
    } else {
        totalScore += 40; 
    }

    
    const userInterests = (volunteer.interests || []).map(i => i.toLowerCase());
    const oppCause = (opportunity.category || '').toLowerCase();
    
    if (userInterests.includes(oppCause)) {
        totalScore += 30;
    }

   
    const userPref = (volunteer.locationPreference || 'hybrid').toLowerCase();
    const oppLoc = (opportunity.locationType || 'remote').toLowerCase();

    if (oppLoc === 'remote') {
        totalScore += 20;
    } else if (userPref === 'on-site' && oppLoc === 'on-site') {
        totalScore += 20;
    } else if (userPref === 'hybrid' && (oppLoc === 'on-site' || oppLoc === 'hybrid')) {
        totalScore += 20;
    }

    const userHours = volunteer.availableHoursPerWeek || 0;
    const requiredHours = opportunity.hoursPerWeek || 1;

    if (userHours >= requiredHours) {
        totalScore += 10;
    } else {
        const availabilityScore = (userHours / requiredHours) * 10;
        totalScore += availabilityScore;
    }

    return Math.round(totalScore);
};