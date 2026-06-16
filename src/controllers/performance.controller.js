const prisma = require('../config/db');

exports.addRecord = async (req, res) => {
  const { type, subject, name, score, maxScore, gpaValue, date } = req.body;

  if (!type || !name || !date) {
    return res.status(400).json({ error: 'Type, name, and date are required.' });
  }

  if (type === 'GPA' && gpaValue === undefined) {
    return res.status(400).json({ error: 'GPA value is required for GPA record type.' });
  }

  if (type !== 'GPA' && (score === undefined || maxScore === undefined)) {
    return res.status(400).json({ error: 'Score and maximum score are required.' });
  }

  try {
    const record = await prisma.academicRecord.create({
      data: {
        studentId: req.user.profileId,
        type,
        subject: subject || 'N/A',
        name,
        score: type === 'GPA' ? parseFloat(gpaValue) : parseFloat(score),
        maxScore: type === 'GPA' ? 4.0 : parseFloat(maxScore),
        gpaValue: type === 'GPA' ? parseFloat(gpaValue) : null,
        date: new Date(date)
      }
    });

    return res.status(201).json({
      message: 'Academic record added successfully.',
      record
    });
  } catch (error) {
    console.error('Add academic record error:', error);
    return res.status(500).json({ error: 'Internal server error adding academic record.' });
  }
};

exports.getRecords = async (req, res) => {
  try {
    const records = await prisma.academicRecord.findMany({
      where: { studentId: req.user.profileId },
      orderBy: { date: 'asc' }
    });
    return res.json({ records });
  } catch (error) {
    console.error('Get academic records error:', error);
    return res.status(500).json({ error: 'Internal server error fetching academic records.' });
  }
};

exports.deleteRecord = async (req, res) => {
  const { id } = req.params;

  try {
    const record = await prisma.academicRecord.findFirst({
      where: { id, studentId: req.user.profileId }
    });

    if (!record) {
      return res.status(404).json({ error: 'Academic record not found or unauthorized.' });
    }

    await prisma.academicRecord.delete({ where: { id } });
    return res.json({ message: 'Academic record deleted successfully.' });
  } catch (error) {
    console.error('Delete academic record error:', error);
    return res.status(500).json({ error: 'Internal server error deleting academic record.' });
  }
};

exports.getPerformanceSummary = async (req, res) => {
  try {
    const records = await prisma.academicRecord.findMany({
      where: { studentId: req.user.profileId },
      orderBy: { date: 'asc' }
    });

    if (records.length === 0) {
      return res.json({
        averageGradePercent: 0,
        averageGPA: 0,
        improvementPercentage: 0,
        trends: []
      });
    }

    // Filter GPA records
    const gpaRecords = records.filter(r => r.type === 'GPA');
    // Filter non-GPA graded items (quizzes, assignments, exams)
    const gradeRecords = records.filter(r => r.type !== 'GPA');

    // Calculate average grade percent
    let averageGradePercent = 0;
    if (gradeRecords.length > 0) {
      const sumPercents = gradeRecords.reduce((sum, record) => {
        const percent = (record.score / record.maxScore) * 100;
        return sum + percent;
      }, 0);
      averageGradePercent = sumPercents / gradeRecords.length;
    }

    // Calculate average GPA
    let averageGPA = 0;
    if (gpaRecords.length > 0) {
      const sumGPA = gpaRecords.reduce((sum, r) => sum + r.score, 0);
      averageGPA = sumGPA / gpaRecords.length;
    } else if (gradeRecords.length > 0) {
      // Map average percent to GPA on a 4.0 scale roughly: (percentage / 100) * 4
      averageGPA = (averageGradePercent / 100) * 4;
    }

    // Calculate Improvement Percentage
    // Look at non-GPA records: compare the average of the last 3 marks with the first 3 marks (or similar)
    let improvementPercentage = 0;
    if (gradeRecords.length > 1) {
      const firstGradePercent = (gradeRecords[0].score / gradeRecords[0].maxScore) * 100;
      const lastGradePercent = (gradeRecords[gradeRecords.length - 1].score / gradeRecords[gradeRecords.length - 1].maxScore) * 100;

      if (firstGradePercent > 0) {
        improvementPercentage = ((lastGradePercent - firstGradePercent) / firstGradePercent) * 100;
      }
    } else if (gpaRecords.length > 1) {
      const firstGPA = gpaRecords[0].score;
      const lastGPA = gpaRecords[gpaRecords.length - 1].score;

      if (firstGPA > 0) {
        improvementPercentage = ((lastGPA - firstGPA) / firstGPA) * 100;
      }
    }

    // Prepare trends format
    const trends = records.map(r => ({
      id: r.id,
      name: r.name,
      type: r.type,
      subject: r.subject,
      percent: r.type === 'GPA' ? (r.score / 4.0) * 100 : (r.score / r.maxScore) * 100,
      gpaValue: r.gpaValue,
      score: r.score,
      maxScore: r.maxScore,
      date: r.date
    }));

    return res.json({
      averageGradePercent: parseFloat(averageGradePercent.toFixed(2)),
      averageGPA: parseFloat(averageGPA.toFixed(2)),
      improvementPercentage: parseFloat(improvementPercentage.toFixed(2)),
      trends
    });
  } catch (error) {
    console.error('Fetch performance summary error:', error);
    return res.status(500).json({ error: 'Internal server error aggregating academic stats.' });
  }
};
