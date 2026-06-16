const prisma = require('../config/db');

// Calculate Time Management Score (0 - 100) based on scale answers
const calculateTimeManagementScore = (answers, questions) => {
  let totalPoints = 0;
  let maxPossiblePoints = 0;

  questions.forEach(q => {
    if (q.type === 'SCALE') {
      const answerVal = Number(answers[q.id]);
      if (!isNaN(answerVal)) {
        totalPoints += answerVal; // expected response 1 to 5
        maxPossiblePoints += 5;
      }
    }
  });

  if (maxPossiblePoints === 0) return 50; // default midpoint if no scale questions

  // Scale: if min possible is (questions count * 1), let's map:
  // Score = ((actual - min) / (max - min)) * 100
  const minPoints = questions.filter(q => q.type === 'SCALE').length;
  if (maxPossiblePoints === minPoints) return 100;

  const score = ((totalPoints - minPoints) / (maxPossiblePoints - minPoints)) * 100;
  return Math.round(score);
};

// Student submits a survey response
exports.submitResponse = async (req, res) => {
  const { surveyId, answers } = req.body; // answers is an object: { questionId: value }

  if (!surveyId || !answers) {
    return res.status(400).json({ error: 'Survey ID and answers are required.' });
  }

  try {
    const survey = await prisma.survey.findUnique({
      where: { id: surveyId },
      include: { questions: true }
    });

    if (!survey || !survey.isActive) {
      return res.status(404).json({ error: 'Survey not found or inactive.' });
    }

    const timeManagementScore = calculateTimeManagementScore(answers, survey.questions);

    // Save response
    const response = await prisma.surveyResponse.create({
      data: {
        surveyId,
        studentId: req.user.profileId,
        answers: JSON.stringify(answers),
        timeManagementScore
      }
    });

    // Create confirmation notification
    await prisma.notification.create({
      data: {
        userId: req.user.id,
        title: 'Survey Submitted',
        message: `Thank you for completing the weekly survey. Your calculated Time Management Score is ${timeManagementScore}/100.`
      }
    });

    return res.status(201).json({
      message: 'Survey submitted successfully.',
      timeManagementScore,
      response
    });
  } catch (error) {
    console.error('Submit survey response error:', error);
    return res.status(500).json({ error: 'Internal server error submitting survey.' });
  }
};

// Student fetches surveys list and completion status
exports.getSurveysForStudent = async (req, res) => {
  try {
    const surveys = await prisma.survey.findMany({
      where: { isActive: true },
      include: {
        questions: true,
        responses: {
          where: { studentId: req.user.profileId }
        }
      }
    });

    // Format output to show if student has completed it
    const formattedSurveys = surveys.map(s => {
      const completed = s.responses.length > 0;
      return {
        id: s.id,
        title: s.title,
        description: s.description,
        questions: s.questions.map(q => ({
          id: q.id,
          text: q.text,
          type: q.type,
          category: q.category,
          options: q.options ? JSON.parse(q.options) : []
        })),
        completed,
        score: completed ? s.responses[0].timeManagementScore : null,
        submittedAt: completed ? s.responses[0].createdAt : null
      };
    });

    return res.json({ surveys: formattedSurveys });
  } catch (error) {
    console.error('Fetch student surveys error:', error);
    return res.status(500).json({ error: 'Internal server error fetching surveys.' });
  }
};


// ADMIN: View responses and manage surveys
exports.adminGetSurveys = async (req, res) => {
  try {
    const surveys = await prisma.survey.findMany({
      include: {
        questions: true,
        _count: { select: { responses: true } }
      }
    });

    const formatted = surveys.map(s => ({
      ...s,
      questions: s.questions.map(q => ({
        ...q,
        options: q.options ? JSON.parse(q.options) : []
      }))
    }));

    return res.json({ surveys: formatted });
  } catch (error) {
    console.error('Admin get surveys error:', error);
    return res.status(500).json({ error: 'Internal server error fetching surveys for admin.' });
  }
};

exports.adminCreateSurvey = async (req, res) => {
  const { title, description, questions } = req.body;

  if (!title || !questions || !Array.isArray(questions) || questions.length === 0) {
    return res.status(400).json({ error: 'Survey title and questions list are required.' });
  }

  try {
    const survey = await prisma.survey.create({
      data: {
        title,
        description: description || '',
        isActive: true
      }
    });

    // Create questions
    const questionPromises = questions.map(q => {
      return prisma.surveyQuestion.create({
        data: {
          surveyId: survey.id,
          text: q.text,
          type: q.type, // "SCALE" | "MULTIPLE_CHOICE" | "TEXT"
          options: q.options ? JSON.stringify(q.options) : null,
          category: q.category // "STUDY_HABITS" | "MOTIVATION" | "STRESS" | "PRODUCTIVITY" | "PLANNER_SATISFACTION"
        }
      });
    });

    await Promise.all(questionPromises);

    // Broadcast survey notification to all students
    const students = await prisma.studentProfile.findMany();
    const notificationPromises = students.map(s => {
      return prisma.notification.create({
        data: {
          userId: s.userId,
          title: 'New Survey Available',
          message: `A new weekly research survey is available: "${survey.title}". Please fill it out to support the study.`
        }
      });
    });
    await Promise.all(notificationPromises);

    const fullSurvey = await prisma.survey.findUnique({
      where: { id: survey.id },
      include: { questions: true }
    });

    return res.status(201).json({
      message: 'Survey created and broadcasted successfully.',
      survey: fullSurvey
    });
  } catch (error) {
    console.error('Admin create survey error:', error);
    return res.status(500).json({ error: 'Internal server error creating survey.' });
  }
};

exports.adminEditSurvey = async (req, res) => {
  const { id } = req.params;
  const { title, description, isActive } = req.body;

  try {
    const survey = await prisma.survey.findUnique({ where: { id } });
    if (!survey) {
      return res.status(404).json({ error: 'Survey not found.' });
    }

    const updated = await prisma.survey.update({
      where: { id },
      data: {
        title: title !== undefined ? title : survey.title,
        description: description !== undefined ? description : survey.description,
        isActive: isActive !== undefined ? isActive : survey.isActive
      }
    });

    return res.json({
      message: 'Survey header updated successfully.',
      survey: updated
    });
  } catch (error) {
    console.error('Admin edit survey error:', error);
    return res.status(500).json({ error: 'Internal server error updating survey.' });
  }
};

exports.adminGetResponses = async (req, res) => {
  try {
    const responses = await prisma.surveyResponse.findMany({
      include: {
        survey: true,
        student: {
          include: {
            researchGroup: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const formatted = responses.map(r => ({
      id: r.id,
      surveyId: r.surveyId,
      surveyTitle: r.survey.title,
      studentId: r.studentId,
      studentName: r.student.name,
      researchGroupId: r.student.researchGroupId,
      researchGroupName: r.student.researchGroup ? r.student.researchGroup.name : 'Unassigned',
      answers: JSON.parse(r.answers),
      timeManagementScore: r.timeManagementScore,
      createdAt: r.createdAt
    }));

    return res.json({ responses: formatted });
  } catch (error) {
    console.error('Admin get survey responses error:', error);
    return res.status(500).json({ error: 'Internal server error fetching survey responses.' });
  }
};
