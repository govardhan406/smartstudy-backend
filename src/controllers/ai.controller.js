const prisma = require('../config/db');

exports.getRecommendations = async (req, res) => {
  try {
    const studentId = req.user.profileId;
    if (!studentId) {
      return res.status(400).json({ error: 'Student profile required for recommendations.' });
    }

    // Fetch student data
    const student = await prisma.studentProfile.findUnique({
      where: { id: studentId },
      include: {
        studySessions: { orderBy: { date: 'desc' }, take: 10 },
        studyTasks: { where: { status: { not: 'COMPLETED' } } },
        manualPlans: { orderBy: { date: 'desc' }, take: 10 },
        surveyResponses: { orderBy: { createdAt: 'desc' }, take: 3 }
      }
    });

    const recommendations = [];

    // Analyze Study Sessions & Productivity
    const sessions = student.studySessions;
    const avgProductivity = sessions.length > 0
      ? sessions.reduce((sum, s) => sum + s.productivityRating, 0) / sessions.length
      : null;
    const totalHours = sessions.reduce((sum, s) => sum + s.duration, 0);

    // Productivity Recommendation
    if (avgProductivity !== null && avgProductivity < 6) {
      recommendations.push({
        id: 'rec_productivity',
        category: 'Productivity Improvement',
        title: 'Adopt the Pomodoro Technique',
        description: `Your average study productivity rating is currently ${avgProductivity.toFixed(1)}/10. Try studying in 25-minute highly-focused intervals followed by a 5-minute break. This prevents mental fatigue and maintains high concentration levels.`,
        priority: 'HIGH'
      });
    } else if (sessions.length > 0 && avgProductivity >= 8) {
      recommendations.push({
        id: 'rec_productivity',
        category: 'Productivity Improvement',
        title: 'Maintain Peak Energy Alignment',
        description: `Excellent focus! Your average productivity rating is ${avgProductivity.toFixed(1)}/10. Notice the time of day when you logged these sessions and schedule your most complex subjects during these peak performance windows.`,
        priority: 'LOW'
      });
    }

    // Study Hours Recommendation
    const weeklyHoursTarget = 15;
    if (sessions.length > 0 && totalHours < 8) {
      recommendations.push({
        id: 'rec_schedule',
        category: 'Study Schedule',
        title: 'Increase Weekly Study Volume',
        description: `You logged ${totalHours.toFixed(1)} hours of study in your recent sessions. To meet academic standards, aim to distribute at least 12-15 hours weekly. Block 2 hours in your morning or evening calendar explicitly for study sessions.`,
        priority: 'HIGH'
      });
    } else {
      recommendations.push({
        id: 'rec_schedule',
        category: 'Study Schedule',
        title: 'Consistent Distribution Strategy',
        description: 'Your study logs show consistent activity. Keep study sessions between 1.5 to 2.5 hours per sitting to optimize memory retention without burning out.',
        priority: 'MEDIUM'
      });
    }

    // Deadline & Task Management Recommendation (Group A vs Group B)
    if (req.user.researchGroupId === 'GROUP_A') {
      const activeTasks = student.studyTasks;
      const highPriorityTasks = activeTasks.filter(t => t.priority === 'HIGH');
      const urgentTasks = activeTasks.filter(t => {
        const diff = new Date(t.deadline) - new Date();
        return diff > 0 && diff < (48 * 60 * 60 * 1000); // within 48 hours
      });

      if (urgentTasks.length > 0) {
        recommendations.push({
          id: 'rec_deadlines',
          category: 'Deadline Management',
          title: 'Urgent Deadline Warning',
          description: `You have ${urgentTasks.length} task(s) due within the next 48 hours (including "${urgentTasks[0].title}"). Pause all lower-priority activities and focus on completing these immediate milestones.`,
          priority: 'CRITICAL'
        });
      }

      if (highPriorityTasks.length > 0) {
        recommendations.push({
          id: 'rec_priority',
          category: 'Priority Management',
          title: 'Priority-First Ordering',
          description: `You have ${highPriorityTasks.length} active high-priority task(s). Apply the Eisenhower Matrix: complete these tasks first before working on medium or low-priority goals.`,
          priority: 'MEDIUM'
        });
      }
    } else if (req.user.researchGroupId === 'GROUP_B') {
      // Analyze manual logs planned vs completed
      const logs = student.manualPlans;
      if (logs.length > 0) {
        const totalPlanned = logs.reduce((sum, l) => sum + l.tasksPlanned, 0);
        const totalCompleted = logs.reduce((sum, l) => sum + l.tasksCompleted, 0);
        const completionRate = totalPlanned > 0 ? (totalCompleted / totalPlanned) * 100 : 100;

        if (completionRate < 70) {
          recommendations.push({
            id: 'rec_manual_completion',
            category: 'Task Execution',
            title: 'Refine Daily Planning Estimates',
            description: `You have completed ${completionRate.toFixed(1)}% of your planned tasks recently. You may be over-committing. Try planning 20% fewer tasks daily and focus on completing them 100% before adding more.`,
            priority: 'HIGH'
          });
        }
      }
    }

    // Survey & Stress Level Analysis
    const surveys = student.surveyResponses;
    if (surveys.length > 0) {
      const answersObj = JSON.parse(surveys[0].answers);
      // Let's look for questions related to STRESS
      const tmScore = surveys[0].timeManagementScore;
      
      if (tmScore < 50) {
        recommendations.push({
          id: 'rec_stress',
          category: 'Stress Management',
          title: 'Decompress and De-stress',
          description: `Your weekly time management assessment was low (${tmScore}/100). Poor time management causes elevated anxiety. Spend 10 minutes at the start of your day mapping tasks, and set strict boundaries between study time and relaxation.`,
          priority: 'HIGH'
        });
      } else {
        recommendations.push({
          id: 'rec_wellbeing',
          category: 'Stress Management',
          title: 'Active Recovery Intervals',
          description: 'Ensure you allocate at least one full day of rest per week. Studies show that active recovery (hobbies, exercise, social time) increases subsequent study productivity by up to 25%.',
          priority: 'LOW'
        });
      }
    } else {
      recommendations.push({
        id: 'rec_assessment',
        category: 'Assessment Reminder',
        title: 'Complete Your Weekly survey',
        description: 'Complete the weekly Time Management questionnaire so the AI can evaluate your organizational structure and stress scores to provide tailored study schedules.',
        priority: 'MEDIUM'
      });
    }

    // If no recommendations generated, give a default
    if (recommendations.length === 0) {
      recommendations.push({
        id: 'rec_default',
        category: 'Study Strategy',
        title: 'Start Tracking Your Habits',
        description: 'Welcome to the platform! Begin logging your study sessions and creating planner tasks. The recommendation engine will analyze your data and deliver personalized academic insights within 24 hours.',
        priority: 'MEDIUM'
      });
    }

    return res.json({ recommendations });
  } catch (error) {
    console.error('Fetch recommendations error:', error);
    return res.status(500).json({ error: 'Internal server error calculating AI recommendations.' });
  }
};

// Generates an hourly timeline schedule based on available study hours and user's priority tasks
exports.generateScheduleTimeline = async (req, res) => {
  const { availableHours, startHour } = req.body; // e.g. availableHours: 3.5, startHour: "14:00"
  const studentId = req.user.profileId;

  if (!availableHours) {
    return res.status(400).json({ error: 'Available hours is required.' });
  }

  const hours = parseFloat(availableHours);
  const startHStr = startHour || "09:00";
  const [startH, startM] = startHStr.split(':').map(Number);

  try {
    // Fetch pending tasks for Group A or default subjects
    const tasks = studentId ? await prisma.studyTask.findMany({
      where: { studentId, status: { not: 'COMPLETED' } },
      orderBy: [
        { priority: 'desc' }, // HIGH, then MEDIUM, then LOW (ordered alphabetically, but we will sort manually)
        { deadline: 'asc' }
      ]
    }) : [];

    // Custom sort: HIGH (1), MEDIUM (2), LOW (3)
    const priorityWeight = { HIGH: 1, MEDIUM: 2, LOW: 3 };
    tasks.sort((a, b) => priorityWeight[a.priority] - priorityWeight[b.priority]);

    const timeline = [];
    let allocatedHours = 0;
    let currentMins = startH * 60 + startM;

    const subjectsList = ['Mathematics', 'Computer Science', 'Physics', 'Biology', 'Chemistry'];

    const formatMinsToTime = (mins) => {
      const h = Math.floor(mins / 60) % 24;
      const m = mins % 60;
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
    };

    if (tasks.length > 0) {
      // Allocate available hours to tasks
      for (let i = 0; i < tasks.length; i++) {
        if (allocatedHours >= hours) break;

        const task = tasks[i];
        const taskDuration = Math.min(task.estimatedHours, hours - allocatedHours);
        if (taskDuration <= 0) break;

        const endMins = currentMins + Math.round(taskDuration * 60);

        timeline.push({
          timeFrame: `${formatMinsToTime(currentMins)} - ${formatMinsToTime(endMins)}`,
          subject: task.subject,
          taskName: task.title,
          priority: task.priority,
          duration: taskDuration
        });

        allocatedHours += taskDuration;
        currentMins = endMins + 10; // add 10-minute transition break
      }
    }

    // Fill remaining hours with default subject study blocks
    if (allocatedHours < hours) {
      const remaining = hours - allocatedHours;
      const blockDuration = Math.min(remaining, 1.5); // max 1.5 hr blocks
      const subject = studentId 
        ? (await prisma.studentProfile.findUnique({ where: { id: studentId } })).department 
        : 'General Study';

      const endMins = currentMins + Math.round(blockDuration * 60);

      timeline.push({
        timeFrame: `${formatMinsToTime(currentMins)} - ${formatMinsToTime(endMins)}`,
        subject: subject,
        taskName: 'Focused Subject Review',
        priority: 'MEDIUM',
        duration: blockDuration
      });

      allocatedHours += blockDuration;
    }

    return res.json({
      message: 'AI schedule generated successfully.',
      availability: hours,
      timeline
    });
  } catch (error) {
    console.error('AI Schedule Builder error:', error);
    return res.status(500).json({ error: 'Internal server error generating schedule timeline.' });
  }
};
