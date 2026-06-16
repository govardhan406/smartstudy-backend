const prisma = require('../config/db');

// Helper to calculate hours from "HH:MM" start and end times
const calculateDuration = (startTime, endTime) => {
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);

  let startMinutes = startH * 60 + startM;
  let endMinutes = endH * 60 + endM;

  if (endMinutes < startMinutes) {
    // Session cross midnight
    endMinutes += 24 * 60;
  }

  return (endMinutes - startMinutes) / 60.0;
};

exports.logSession = async (req, res) => {
  const { subject, date, startTime, endTime, productivityRating, notes } = req.body;

  if (!subject || !date || !startTime || !endTime || productivityRating === undefined) {
    return res.status(400).json({ error: 'Subject, date, startTime, endTime, and productivityRating are required.' });
  }

  try {
    const duration = calculateDuration(startTime, endTime);
    const rating = parseInt(productivityRating);

    if (rating < 1 || rating > 10) {
      return res.status(400).json({ error: 'Productivity rating must be between 1 and 10.' });
    }

    const session = await prisma.studySession.create({
      data: {
        studentId: req.user.profileId,
        subject,
        date: new Date(date),
        startTime,
        endTime,
        duration,
        productivityRating: rating,
        notes
      }
    });

    return res.status(201).json({
      message: 'Study session logged successfully.',
      session
    });
  } catch (error) {
    console.error('Log study session error:', error);
    return res.status(500).json({ error: 'Internal server error logging session.' });
  }
};

exports.getSessions = async (req, res) => {
  try {
    const sessions = await prisma.studySession.findMany({
      where: { studentId: req.user.profileId },
      orderBy: { date: 'desc' }
    });
    return res.json({ sessions });
  } catch (error) {
    console.error('Get sessions error:', error);
    return res.status(500).json({ error: 'Internal server error fetching study sessions.' });
  }
};

exports.deleteSession = async (req, res) => {
  const { id } = req.params;

  try {
    const session = await prisma.studySession.findFirst({
      where: { id, studentId: req.user.profileId }
    });

    if (!session) {
      return res.status(404).json({ error: 'Study session not found or unauthorized.' });
    }

    await prisma.studySession.delete({ where: { id } });
    return res.json({ message: 'Study session deleted successfully.' });
  } catch (error) {
    console.error('Delete study session error:', error);
    return res.status(500).json({ error: 'Internal server error deleting session.' });
  }
};

// Returns study hour summary stats (Daily, Weekly, Monthly)
exports.getStudyHoursSummary = async (req, res) => {
  try {
    const sessions = await prisma.studySession.findMany({
      where: { studentId: req.user.profileId }
    });

    const now = new Date();
    
    // Normalized check bounds
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

    // Current Week bounds (start from Sunday)
    const sunday = new Date(now);
    sunday.setDate(now.getDate() - now.getDay());
    sunday.setHours(0,0,0,0);
    const saturday = new Date(sunday);
    saturday.setDate(sunday.getDate() + 7);

    // Current Month bounds
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    let dailyHours = 0;
    let weeklyHours = 0;
    let monthlyHours = 0;
    let totalHours = 0;

    sessions.forEach(session => {
      const sDate = new Date(session.date);
      totalHours += session.duration;

      // Check daily
      if (sDate >= todayStart && sDate < todayEnd) {
        dailyHours += session.duration;
      }
      // Check weekly
      if (sDate >= sunday && sDate < saturday) {
        weeklyHours += session.duration;
      }
      // Check monthly
      if (sDate >= monthStart && sDate < nextMonthStart) {
        monthlyHours += session.duration;
      }
    });

    return res.json({
      dailyHours,
      weeklyHours,
      monthlyHours,
      totalHours
    });
  } catch (error) {
    console.error('Fetch study hours summary error:', error);
    return res.status(500).json({ error: 'Internal server error aggregating study hours.' });
  }
};
