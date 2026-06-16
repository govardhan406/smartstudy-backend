const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database started...');

  // 1. Clean existing data (cascading deletes will handle this, but let's clear explicitly)
  await prisma.user.deleteMany({});
  await prisma.researchGroup.deleteMany({});
  await prisma.survey.deleteMany({});
  console.log('Cleared existing data.');

  // 2. Re-create Research Groups
  const groupA = await prisma.researchGroup.create({
    data: {
      id: 'GROUP_A',
      name: 'Group A: Digital Study Planner Users',
      description: 'Students using the interactive digital study planner application.'
    }
  });

  const groupB = await prisma.researchGroup.create({
    data: {
      id: 'GROUP_B',
      name: 'Group B: Manual Planning Users',
      description: 'Students manually tracking planned vs completed study hours.'
    }
  });
  console.log('Created Research Groups.');

  // 3. Create Admin Account
  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  await prisma.user.create({
    data: {
      email: 'admin@studyplanner.org',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      isVerified: true
    }
  });
  console.log('Created Admin account (admin@studyplanner.org / admin123).');

  // 4. Create Research Survey
  const survey = await prisma.survey.create({
    data: {
      title: 'Weekly Time Management & Academic Productivity Assessment',
      description: 'Weekly research questionnaire to evaluate deadline meeting, study utilization, planning effectiveness, and stress levels.',
      isActive: true
    }
  });

  const q1 = await prisma.surveyQuestion.create({
    data: {
      surveyId: survey.id,
      text: 'How consistently did you meet your academic deadlines this week?',
      type: 'SCALE',
      category: 'STUDY_HABITS'
    }
  });

  const q2 = await prisma.surveyQuestion.create({
    data: {
      surveyId: survey.id,
      text: 'How effectively did you prioritize and organize your study tasks?',
      type: 'SCALE',
      category: 'PRODUCTIVITY'
    }
  });

  const q3 = await prisma.surveyQuestion.create({
    data: {
      surveyId: survey.id,
      text: 'Rate your overall academic productivity and time utilization this week.',
      type: 'SCALE',
      category: 'PRODUCTIVITY'
    }
  });

  const q4 = await prisma.surveyQuestion.create({
    data: {
      surveyId: survey.id,
      text: 'How well did you manage academic stress and load balance this week?',
      type: 'SCALE',
      category: 'STRESS'
    }
  });

  const q5 = await prisma.surveyQuestion.create({
    data: {
      surveyId: survey.id,
      text: 'Rate the efficiency of your current study planning methodology (App or Manual).',
      type: 'SCALE',
      category: 'PLANNER_SATISFACTION'
    }
  });
  console.log('Created research surveys and questions.');

  // 5. Create Students (5 in Group A, 5 in Group B)
  const studentPasswordHash = await bcrypt.hash('student123', 10);

  const groupAData = [
    { name: 'Amara Okafor', email: 'amara@uni.edu', age: 20, gender: 'FEMALE', level: 'UNDERGRADUATE', inst: 'State University', dept: 'Computer Science', sem: 'Semester 4' },
    { name: 'Brian Patel', email: 'brian@uni.edu', age: 21, gender: 'MALE', level: 'UNDERGRADUATE', inst: 'State University', dept: 'Electrical Engineering', sem: 'Semester 6' },
    { name: 'Chloe Dubois', email: 'chloe@uni.edu', age: 19, gender: 'FEMALE', level: 'UNDERGRADUATE', inst: 'Metropolitan College', dept: 'Biology', sem: 'Semester 2' },
    { name: 'Daniel Kim', email: 'daniel@uni.edu', age: 23, gender: 'MALE', level: 'POSTGRADUATE', inst: 'State University', dept: 'Data Science', sem: 'Semester 1' },
    { name: 'Elena Rostova', email: 'elena@uni.edu', age: 22, gender: 'FEMALE', level: 'UNDERGRADUATE', inst: 'Metropolitan College', dept: 'Chemistry', sem: 'Semester 5' }
  ];

  const groupBData = [
    { name: 'Fahad Al-Mansoor', email: 'fahad@uni.edu', age: 21, gender: 'MALE', level: 'UNDERGRADUATE', inst: 'State University', dept: 'Computer Science', sem: 'Semester 4' },
    { name: 'Grace Higgins', email: 'grace@uni.edu', age: 20, gender: 'FEMALE', level: 'UNDERGRADUATE', inst: 'State University', dept: 'Economics', sem: 'Semester 3' },
    { name: 'Hiroshi Tanaka', email: 'hiroshi@uni.edu', age: 22, gender: 'MALE', level: 'UNDERGRADUATE', inst: 'Metropolitan College', dept: 'Physics', sem: 'Semester 6' },
    { name: 'Isabella Rossi', email: 'isabella@uni.edu', age: 20, gender: 'FEMALE', level: 'UNDERGRADUATE', inst: 'Metropolitan College', dept: 'Psychology', sem: 'Semester 4' },
    { name: 'Jack Miller', email: 'jack@uni.edu', age: 24, gender: 'MALE', level: 'POSTGRADUATE', inst: 'State University', dept: 'MBA', sem: 'Semester 2' }
  ];

  // Helper to generate dates
  const getDateDaysAgo = (days) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d;
  };

  // Seed Group A Students
  for (let i = 0; i < groupAData.length; i++) {
    const s = groupAData[i];
    const user = await prisma.user.create({
      data: {
        email: s.email,
        passwordHash: studentPasswordHash,
        role: 'STUDENT',
        isVerified: true
      }
    });

    const profile = await prisma.studentProfile.create({
      data: {
        userId: user.id,
        name: s.name,
        age: s.age,
        gender: s.gender,
        academicLevel: s.level,
        institution: s.inst,
        department: s.dept,
        semester: s.sem,
        contactInfo: '+1-555-010' + i,
        researchGroupId: 'GROUP_A'
      }
    });

    // Seed Study Sessions (High hours, high productivity: mean productivity ~ 8.2, weekly hours ~ 16)
    const subjects = ['Data Structures', 'Algorithms', 'Database Systems', 'Linear Algebra'];
    for (let d = 1; d <= 12; d++) {
      await prisma.studySession.create({
        data: {
          studentId: profile.id,
          subject: subjects[d % subjects.length],
          date: getDateDaysAgo(d),
          startTime: '09:00',
          endTime: '11:30',
          duration: 2.5,
          productivityRating: 7 + (d % 4), // Ratings 7, 8, 9, 10
          notes: 'Productive session using the digital calendar tasks layout.'
        }
      });
    }

    // Seed Tasks (Group A only)
    for (let t = 1; t <= 6; t++) {
      await prisma.studyTask.create({
        data: {
          studentId: profile.id,
          title: `Assignment ${t} for ${subjects[t % subjects.length]}`,
          subject: subjects[t % subjects.length],
          priority: t % 3 === 0 ? 'HIGH' : (t % 3 === 1 ? 'MEDIUM' : 'LOW'),
          estimatedHours: 2.0 + t,
          deadline: getDateDaysAgo(t - 4), // some completed in past, some upcoming
          status: t <= 4 ? 'COMPLETED' : 'TODO' // 66% completion rate
        }
      });
    }

    // Seed Grades / Academic Performance (GPA Mean ~ 3.58)
    const gpas = [3.5, 3.7, 3.6, 3.8];
    for (let sem = 1; sem <= 4; sem++) {
      await prisma.academicRecord.create({
        data: {
          studentId: profile.id,
          type: 'GPA',
          subject: 'N/A',
          name: `Semester ${sem} GPA`,
          score: gpas[sem - 1] || 3.6,
          maxScore: 4.0,
          gpaValue: gpas[sem - 1] || 3.6,
          date: getDateDaysAgo(120 - (sem * 30))
        }
      });
    }
    // Graded marks
    for (let m = 1; m <= 4; m++) {
      await prisma.academicRecord.create({
        data: {
          studentId: profile.id,
          type: m % 2 === 0 ? 'MIDTERM' : 'QUIZ',
          subject: subjects[m % subjects.length],
          name: m % 2 === 0 ? 'Midterm Exam' : 'Quiz ' + m,
          score: 82 + (m * 4), // 86, 90, 94, 98
          maxScore: 100,
          date: getDateDaysAgo(30 - (m * 5))
        }
      });
    }

    // Seed Survey Response (High scores, Mean TM Score ~ 86)
    // Scale answer is 1-5. Group A chooses 4s and 5s
    const answers = {
      [q1.id]: 4 + (i % 2),
      [q2.id]: 5,
      [q3.id]: 4 + (i % 2),
      [q4.id]: 4,
      [q5.id]: 5
    };
    // Math: Sum of scores = 4+5+4+4+5 = 22. Max possible points = 25, Min = 5
    // Score = ((22-5)/(25-5))*100 = (17/20)*100 = 85
    const totalPoints = Object.values(answers).reduce((sum, val) => sum + val, 0);
    const tmScore = ((totalPoints - 5) / 20) * 100;

    await prisma.surveyResponse.create({
      data: {
        surveyId: survey.id,
        studentId: profile.id,
        answers: JSON.stringify(answers),
        timeManagementScore: tmScore
      }
    });
  }

  // Seed Group B Students
  for (let i = 0; i < groupBData.length; i++) {
    const s = groupBData[i];
    const user = await prisma.user.create({
      data: {
        email: s.email,
        passwordHash: studentPasswordHash,
        role: 'STUDENT',
        isVerified: true
      }
    });

    const profile = await prisma.studentProfile.create({
      data: {
        userId: user.id,
        name: s.name,
        age: s.age,
        gender: s.gender,
        academicLevel: s.level,
        institution: s.inst,
        department: s.dept,
        semester: s.sem,
        contactInfo: '+1-555-020' + i,
        researchGroupId: 'GROUP_B'
      }
    });

    // Seed Study Sessions (Moderate hours, moderate productivity: mean productivity ~ 6.5, weekly hours ~ 10)
    const subjects = ['Data Structures', 'Economics', 'Thermodynamics', 'Organic Chemistry'];
    for (let d = 1; d <= 9; d++) {
      await prisma.studySession.create({
        data: {
          studentId: profile.id,
          subject: subjects[d % subjects.length],
          date: getDateDaysAgo(d),
          startTime: '10:00',
          endTime: '12:00',
          duration: 2.0,
          productivityRating: 5 + (d % 3), // Ratings 5, 6, 7
          notes: 'Logging manually. Planning was a bit disorganized this week.'
        }
      });
    }

    // Seed Manual Logs (Group B only)
    for (let log = 1; log <= 5; log++) {
      await prisma.manualPlan.create({
        data: {
          studentId: profile.id,
          date: getDateDaysAgo(log),
          plannedHours: 3.5,
          completedHours: 2.0,
          tasksPlanned: 5,
          tasksCompleted: 3 // 60% completion rate
        }
      });
    }

    // Seed Grades / Academic Performance (GPA Mean ~ 2.94)
    const gpas = [2.8, 2.9, 3.0, 3.1];
    for (let sem = 1; sem <= 4; sem++) {
      await prisma.academicRecord.create({
        data: {
          studentId: profile.id,
          type: 'GPA',
          subject: 'N/A',
          name: `Semester ${sem} GPA`,
          score: gpas[sem - 1],
          maxScore: 4.0,
          gpaValue: gpas[sem - 1],
          date: getDateDaysAgo(120 - (sem * 30))
        }
      });
    }
    // Graded marks
    for (let m = 1; m <= 4; m++) {
      await prisma.academicRecord.create({
        data: {
          studentId: profile.id,
          type: m % 2 === 0 ? 'MIDTERM' : 'QUIZ',
          subject: subjects[m % subjects.length],
          name: m % 2 === 0 ? 'Midterm Exam' : 'Quiz ' + m,
          score: 68 + (m * 4), // 72, 76, 80, 84
          maxScore: 100,
          date: getDateDaysAgo(30 - (m * 5))
        }
      });
    }

    // Seed Survey Response (Moderate Time Management Score, Mean ~ 60)
    // Scale answer is 1-5. Group B chooses 2s and 3s
    const answers = {
      [q1.id]: 2 + (i % 2),
      [q2.id]: 3,
      [q3.id]: 3,
      [q4.id]: 2 + (i % 2),
      [q5.id]: 3
    };
    // Math: Sum of scores = 2+3+3+2+3 = 13.
    // Score = ((13-5)/(25-5))*100 = (8/20)*100 = 40
    const totalPoints = Object.values(answers).reduce((sum, val) => sum + val, 0);
    const tmScore = ((totalPoints - 5) / 20) * 100;

    await prisma.surveyResponse.create({
      data: {
        surveyId: survey.id,
        studentId: profile.id,
        answers: JSON.stringify(answers),
        timeManagementScore: tmScore
      }
    });
  }

  console.log('Seeding database completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error running seed script:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
