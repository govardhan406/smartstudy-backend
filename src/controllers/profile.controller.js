const prisma = require('../config/db');

exports.createProfile = async (req, res) => {
  const {
    name,
    age,
    gender,
    academicLevel,
    institution,
    department,
    semester,
    contactInfo,
    assignmentMethod // "random" | "GROUP_A" | "GROUP_B" | "pending"
  } = req.body;

  if (!name || !age || !gender || !academicLevel || !institution || !department || !semester || !contactInfo) {
    return res.status(400).json({ error: 'All profile fields are required.' });
  }

  try {
    const existingProfile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id }
    });

    if (existingProfile) {
      return res.status(400).json({ error: 'Profile already exists for this user.' });
    }

    // Determine group assignment
    let researchGroupId = null;
    if (assignmentMethod === 'GROUP_A' || assignmentMethod === 'GROUP_B') {
      researchGroupId = assignmentMethod;
    } else if (assignmentMethod === 'random') {
      researchGroupId = Math.random() < 0.5 ? 'GROUP_A' : 'GROUP_B';
    }
    // If pending or other, researchGroupId remains null (pending assignment)

    const profile = await prisma.studentProfile.create({
      data: {
        userId: req.user.id,
        name,
        age: parseInt(age),
        gender,
        academicLevel,
        institution,
        department,
        semester,
        contactInfo,
        researchGroupId
      },
      include: {
        researchGroup: true
      }
    });

    // Create welcoming notification
    let groupMessage = 'You are currently awaiting group assignment by an Administrator.';
    if (researchGroupId === 'GROUP_A') {
      groupMessage = 'You have been assigned to Group A: Digital Study Planner. You can now access your interactive study calendar and planner!';
    } else if (researchGroupId === 'GROUP_B') {
      groupMessage = 'You have been assigned to Group B: Manual Planning. Please record your weekly planned vs completed study hours in the log.';
    }

    await prisma.notification.create({
      data: {
        userId: req.user.id,
        title: 'Profile Created',
        message: `Your profile has been created successfully. ${groupMessage}`
      }
    });

    return res.status(201).json({
      message: 'Profile created successfully.',
      profile
    });
  } catch (error) {
    console.error('Create profile error:', error);
    return res.status(500).json({ error: 'Internal server error during profile creation.' });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id },
      include: { researchGroup: true }
    });

    if (!profile) {
      return res.status(404).json({ error: 'Profile not found.' });
    }

    return res.json({ profile });
  } catch (error) {
    console.error('Get profile error:', error);
    return res.status(500).json({ error: 'Internal server error fetching profile.' });
  }
};

exports.updateProfile = async (req, res) => {
  const { name, age, gender, academicLevel, institution, department, semester, contactInfo } = req.body;

  try {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id }
    });

    if (!profile) {
      return res.status(404).json({ error: 'Profile not found.' });
    }

    const updatedProfile = await prisma.studentProfile.update({
      where: { userId: req.user.id },
      data: {
        name: name || profile.name,
        age: age ? parseInt(age) : profile.age,
        gender: gender || profile.gender,
        academicLevel: academicLevel || profile.academicLevel,
        institution: institution || profile.institution,
        department: department || profile.department,
        semester: semester || profile.semester,
        contactInfo: contactInfo || profile.contactInfo
      }
    });

    return res.json({
      message: 'Profile updated successfully.',
      profile: updatedProfile
    });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ error: 'Internal server error updating profile.' });
  }
};

// Admin Functions for Profile Assignment
exports.getAllProfiles = async (req, res) => {
  try {
    const profiles = await prisma.studentProfile.findMany({
      include: {
        user: { select: { email: true, isVerified: true, role: true } },
        researchGroup: true
      }
    });
    return res.json({ profiles });
  } catch (error) {
    console.error('Admin get all profiles error:', error);
    return res.status(500).json({ error: 'Internal server error fetching all profiles.' });
  }
};

exports.assignGroup = async (req, res) => {
  const { profileId, researchGroupId } = req.body; // researchGroupId should be "GROUP_A", "GROUP_B", or null (to unassign)

  if (!profileId) {
    return res.status(400).json({ error: 'Profile ID is required.' });
  }

  if (researchGroupId && researchGroupId !== 'GROUP_A' && researchGroupId !== 'GROUP_B') {
    return res.status(400).json({ error: 'Invalid research group ID.' });
  }

  try {
    const profile = await prisma.studentProfile.findUnique({
      where: { id: profileId },
      include: { user: true }
    });

    if (!profile) {
      return res.status(404).json({ error: 'Profile not found.' });
    }

    const updatedProfile = await prisma.studentProfile.update({
      where: { id: profileId },
      data: { researchGroupId }
    });

    // Notify student
    let groupMessage = 'Your group assignment has been updated to pending.';
    if (researchGroupId === 'GROUP_A') {
      groupMessage = 'An administrator has assigned you to Group A: Digital Study Planner. You can now use the full calendar planner!';
    } else if (researchGroupId === 'GROUP_B') {
      groupMessage = 'An administrator has assigned you to Group B: Manual Planning. Please record your weekly planned vs completed hours in the log.';
    }

    await prisma.notification.create({
      data: {
        userId: profile.userId,
        title: 'Group Assignment Updated',
        message: groupMessage
      }
    });

    return res.json({
      message: `Successfully assigned participant to ${researchGroupId || 'pending'}.`,
      profile: updatedProfile
    });
  } catch (error) {
    console.error('Admin group assignment error:', error);
    return res.status(500).json({ error: 'Internal server error during group assignment.' });
  }
};

exports.assignRandomly = async (req, res) => {
  const { profileId } = req.body;

  if (!profileId) {
    return res.status(400).json({ error: 'Profile ID is required.' });
  }

  try {
    const profile = await prisma.studentProfile.findUnique({
      where: { id: profileId },
      include: { user: true }
    });

    if (!profile) {
      return res.status(404).json({ error: 'Profile not found.' });
    }

    const randomGroup = Math.random() < 0.5 ? 'GROUP_A' : 'GROUP_B';

    const updatedProfile = await prisma.studentProfile.update({
      where: { id: profileId },
      data: { researchGroupId: randomGroup }
    });

    // Notify student
    const groupName = randomGroup === 'GROUP_A' ? 'Group A: Digital Study Planner' : 'Group B: Manual Planning';
    const groupMessage = `An administrator has randomly assigned you to ${groupName}. Please view your corresponding dashboard!`;

    await prisma.notification.create({
      data: {
        userId: profile.userId,
        title: 'Group Assignment Updated',
        message: groupMessage
      }
    });

    return res.json({
      message: `Successfully assigned participant randomly to ${randomGroup}.`,
      profile: updatedProfile
    });
  } catch (error) {
    console.error('Admin random group assignment error:', error);
    return res.status(500).json({ error: 'Internal server error during random group assignment.' });
  }
};
