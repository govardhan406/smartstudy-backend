const prisma = require('../config/db');

// Helper to convert objects to CSV string
const jsonToCsv = (data, headers) => {
  const headerRow = headers.join(',') + '\n';
  const rows = data.map(row => {
    return headers.map(header => {
      const val = row[header] !== undefined && row[header] !== null ? row[header] : '';
      // Escape commas and quotes
      const escaped = ('' + val).replace(/"/g, '""');
      return `"${escaped}"`;
    }).join(',');
  }).join('\n');
  return headerRow + rows;
};

exports.getReportData = async (req, res) => {
  const { type } = req.query; // "STUDENT" | "GROUP_COMPARISON" | "RESEARCH_FINDINGS"
  const format = req.query.format || 'JSON'; // "JSON" | "CSV" | "EXCEL"

  try {
    if (type === 'STUDENT') {
      const studentId = req.user.profileId;
      if (!studentId) {
        return res.status(400).json({ error: 'Student profile required for student report.' });
      }

      const profile = await prisma.studentProfile.findUnique({
        where: { id: studentId },
        include: {
          studySessions: true,
          academicRecords: true,
          studyTasks: true,
          manualPlans: true,
          researchGroup: true
        }
      });

      const reportData = {
        studentName: profile.name,
        group: profile.researchGroup ? profile.researchGroup.name : 'Awaiting Assignment',
        institution: profile.institution,
        department: profile.department,
        semester: profile.semester,
        sessionsCount: profile.studySessions.length,
        totalStudyHours: profile.studySessions.reduce((sum, s) => sum + s.duration, 0),
        academicRecordsCount: profile.academicRecords.length,
        studyTasksCount: profile.studyTasks.length,
        manualLogsCount: profile.manualPlans.length
      };

      if (format === 'CSV' || format === 'EXCEL') {
        const csvHeaders = ['Key', 'Value'];
        const csvRows = Object.entries(reportData).map(([k, v]) => ({ Key: k, Value: v }));
        const csvContent = jsonToCsv(csvRows, csvHeaders);

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=student_report_${studentId}.csv`);
        return res.status(200).send(csvContent);
      }

      return res.json({ type, reportData });
    }

    if (type === 'GROUP_COMPARISON' || type === 'RESEARCH_FINDINGS') {
      // Fetch all student profiles and compute basic groupings
      const profiles = await prisma.studentProfile.findMany({
        include: {
          researchGroup: true,
          studySessions: true,
          academicRecords: true,
          studyTasks: true,
          manualPlans: true,
          surveyResponses: true
        }
      });

      const formattedProfiles = profiles.map(p => {
        const studyHours = p.studySessions.reduce((sum, s) => sum + s.duration, 0);
        const gpas = p.academicRecords.filter(r => r.type === 'GPA').map(r => r.score);
        const avgGPA = gpas.length > 0 ? (gpas.reduce((s,v)=>s+v,0) / gpas.length) : null;
        
        let completedRate = 0;
        if (p.researchGroupId === 'GROUP_A') {
          const completed = p.studyTasks.filter(t => t.status === 'COMPLETED').length;
          completedRate = p.studyTasks.length > 0 ? (completed / p.studyTasks.length) * 100 : 0;
        } else {
          const planned = p.manualPlans.reduce((s,m) => s + m.tasksPlanned, 0);
          const completed = p.manualPlans.reduce((s,m) => s + m.tasksCompleted, 0);
          completedRate = planned > 0 ? (completed / planned) * 100 : 0;
        }

        const tmScores = p.surveyResponses.map(s => s.timeManagementScore);
        const avgTMScore = tmScores.length > 0 ? (tmScores.reduce((s,v)=>s+v,0) / tmScores.length) : null;

        return {
          id: p.id,
          name: p.name,
          age: p.age,
          gender: p.gender,
          academicLevel: p.academicLevel,
          institution: p.institution,
          groupName: p.researchGroup ? p.researchGroup.name : 'Unassigned',
          researchGroupId: p.researchGroupId || 'PENDING',
          studyHours: parseFloat(studyHours.toFixed(1)),
          averageGPA: avgGPA ? parseFloat(avgGPA.toFixed(2)) : 'N/A',
          taskCompletionRatePercent: parseFloat(completedRate.toFixed(1)),
          averageTimeManagementScore: avgTMScore ? parseFloat(avgTMScore.toFixed(1)) : 'N/A'
        };
      });

      if (format === 'CSV' || format === 'EXCEL') {
        const headers = [
          'name',
          'groupName',
          'researchGroupId',
          'academicLevel',
          'institution',
          'studyHours',
          'averageGPA',
          'taskCompletionRatePercent',
          'averageTimeManagementScore'
        ];
        const csvContent = jsonToCsv(formattedProfiles, headers);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=group_comparison_report.csv`);
        return res.status(200).send(csvContent);
      }

      return res.json({ type, reportData: formattedProfiles });
    }

    return res.status(400).json({ error: 'Invalid report type requested.' });
  } catch (error) {
    console.error('Generate report error:', error);
    return res.status(500).json({ error: 'Internal server error generating report.' });
  }
};
