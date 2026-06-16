const prisma = require('../config/db');

// GROUP A: Digital Study Planner Tasks CRUD
exports.createTask = async (req, res) => {
  if (req.user.researchGroupId !== 'GROUP_A') {
    return res.status(403).json({ error: 'Access denied. You are not assigned to Group A (Digital Study Planner).' });
  }

  const { title, subject, priority, estimatedHours, deadline, status } = req.body;

  if (!title || !subject || !estimatedHours || !deadline) {
    return res.status(400).json({ error: 'Title, subject, estimated hours, and deadline are required.' });
  }

  try {
    const task = await prisma.studyTask.create({
      data: {
        studentId: req.user.profileId,
        title,
        subject,
        priority: priority || 'MEDIUM',
        estimatedHours: parseFloat(estimatedHours),
        deadline: new Date(deadline),
        status: status || 'TODO'
      }
    });

    return res.status(201).json({
      message: 'Task created successfully.',
      task
    });
  } catch (error) {
    console.error('Create task error:', error);
    return res.status(500).json({ error: 'Internal server error creating task.' });
  }
};

exports.getTasks = async (req, res) => {
  if (req.user.researchGroupId !== 'GROUP_A') {
    return res.status(403).json({ error: 'Access denied. You are not assigned to Group A (Digital Study Planner).' });
  }

  try {
    const tasks = await prisma.studyTask.findMany({
      where: { studentId: req.user.profileId },
      orderBy: { deadline: 'asc' }
    });
    return res.json({ tasks });
  } catch (error) {
    console.error('Get tasks error:', error);
    return res.status(500).json({ error: 'Internal server error fetching tasks.' });
  }
};

exports.updateTask = async (req, res) => {
  if (req.user.researchGroupId !== 'GROUP_A') {
    return res.status(403).json({ error: 'Access denied. You are not assigned to Group A (Digital Study Planner).' });
  }

  const { id } = req.params;
  const { title, subject, priority, estimatedHours, deadline, status } = req.body;

  try {
    const existingTask = await prisma.studyTask.findFirst({
      where: { id, studentId: req.user.profileId }
    });

    if (!existingTask) {
      return res.status(404).json({ error: 'Task not found or unauthorized.' });
    }

    const updatedTask = await prisma.studyTask.update({
      where: { id },
      data: {
        title: title !== undefined ? title : existingTask.title,
        subject: subject !== undefined ? subject : existingTask.subject,
        priority: priority !== undefined ? priority : existingTask.priority,
        estimatedHours: estimatedHours !== undefined ? parseFloat(estimatedHours) : existingTask.estimatedHours,
        deadline: deadline !== undefined ? new Date(deadline) : existingTask.deadline,
        status: status !== undefined ? status : existingTask.status
      }
    });

    // Notify about upcoming deadlines or changes if complete
    if (status === 'COMPLETED' && existingTask.status !== 'COMPLETED') {
      await prisma.notification.create({
        data: {
          userId: req.user.id,
          title: 'Task Completed',
          message: `Great job! You completed the task: "${updatedTask.title}".`
        }
      });
    }

    return res.json({
      message: 'Task updated successfully.',
      task: updatedTask
    });
  } catch (error) {
    console.error('Update task error:', error);
    return res.status(500).json({ error: 'Internal server error updating task.' });
  }
};

exports.deleteTask = async (req, res) => {
  if (req.user.researchGroupId !== 'GROUP_A') {
    return res.status(403).json({ error: 'Access denied. You are not assigned to Group A (Digital Study Planner).' });
  }

  const { id } = req.params;

  try {
    const existingTask = await prisma.studyTask.findFirst({
      where: { id, studentId: req.user.profileId }
    });

    if (!existingTask) {
      return res.status(404).json({ error: 'Task not found or unauthorized.' });
    }

    await prisma.studyTask.delete({ where: { id } });

    return res.json({ message: 'Task deleted successfully.' });
  } catch (error) {
    console.error('Delete task error:', error);
    return res.status(500).json({ error: 'Internal server error deleting task.' });
  }
};


// GROUP B: Manual Planning Log Entries CRUD
exports.createManualPlan = async (req, res) => {
  if (req.user.researchGroupId !== 'GROUP_B') {
    return res.status(403).json({ error: 'Access denied. You are not assigned to Group B (Manual Planning).' });
  }

  const { date, plannedHours, completedHours, tasksPlanned, tasksCompleted } = req.body;

  if (!date || plannedHours === undefined || completedHours === undefined || tasksPlanned === undefined || tasksCompleted === undefined) {
    return res.status(400).json({ error: 'Date, planned hours, completed hours, planned tasks count, and completed tasks count are required.' });
  }

  try {
    const formattedDate = new Date(date);
    formattedDate.setHours(0,0,0,0); // normalize date

    // check if log already exists for this date
    const existingLog = await prisma.manualPlan.findFirst({
      where: {
        studentId: req.user.profileId,
        date: formattedDate
      }
    });

    if (existingLog) {
      return res.status(400).json({ error: 'A manual log already exists for this date. Please edit the existing entry.' });
    }

    const log = await prisma.manualPlan.create({
      data: {
        studentId: req.user.profileId,
        date: formattedDate,
        plannedHours: parseFloat(plannedHours),
        completedHours: parseFloat(completedHours),
        tasksPlanned: parseInt(tasksPlanned),
        tasksCompleted: parseInt(tasksCompleted)
      }
    });

    return res.status(201).json({
      message: 'Manual plan log entry created.',
      log
    });
  } catch (error) {
    console.error('Create manual plan error:', error);
    return res.status(500).json({ error: 'Internal server error saving manual plan.' });
  }
};

exports.getManualPlans = async (req, res) => {
  if (req.user.researchGroupId !== 'GROUP_B') {
    return res.status(403).json({ error: 'Access denied. You are not assigned to Group B (Manual Planning).' });
  }

  try {
    const logs = await prisma.manualPlan.findMany({
      where: { studentId: req.user.profileId },
      orderBy: { date: 'desc' }
    });
    return res.json({ logs });
  } catch (error) {
    console.error('Get manual plans error:', error);
    return res.status(500).json({ error: 'Internal server error fetching logs.' });
  }
};

exports.updateManualPlan = async (req, res) => {
  if (req.user.researchGroupId !== 'GROUP_B') {
    return res.status(403).json({ error: 'Access denied. You are not assigned to Group B (Manual Planning).' });
  }

  const { id } = req.params;
  const { plannedHours, completedHours, tasksPlanned, tasksCompleted } = req.body;

  try {
    const existingLog = await prisma.manualPlan.findFirst({
      where: { id, studentId: req.user.profileId }
    });

    if (!existingLog) {
      return res.status(404).json({ error: 'Log entry not found or unauthorized.' });
    }

    const updatedLog = await prisma.manualPlan.update({
      where: { id },
      data: {
        plannedHours: plannedHours !== undefined ? parseFloat(plannedHours) : existingLog.plannedHours,
        completedHours: completedHours !== undefined ? parseFloat(completedHours) : existingLog.completedHours,
        tasksPlanned: tasksPlanned !== undefined ? parseInt(tasksPlanned) : existingLog.tasksPlanned,
        tasksCompleted: tasksCompleted !== undefined ? parseInt(tasksCompleted) : existingLog.tasksCompleted
      }
    });

    return res.json({
      message: 'Manual planning log entry updated.',
      log: updatedLog
    });
  } catch (error) {
    console.error('Update manual plan error:', error);
    return res.status(500).json({ error: 'Internal server error updating manual plan.' });
  }
};

exports.deleteManualPlan = async (req, res) => {
  if (req.user.researchGroupId !== 'GROUP_B') {
    return res.status(403).json({ error: 'Access denied. You are not assigned to Group B (Manual Planning).' });
  }

  const { id } = req.params;

  try {
    const existingLog = await prisma.manualPlan.findFirst({
      where: { id, studentId: req.user.profileId }
    });

    if (!existingLog) {
      return res.status(404).json({ error: 'Log entry not found or unauthorized.' });
    }

    await prisma.manualPlan.delete({ where: { id } });

    return res.json({ message: 'Log entry deleted.' });
  } catch (error) {
    console.error('Delete manual plan error:', error);
    return res.status(500).json({ error: 'Internal server error deleting log.' });
  }
};
