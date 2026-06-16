const express = require('express');
const router = express.Router();

const { authenticate, authorize } = require('../middleware/auth');

// Controllers
const auth = require('../controllers/auth.controller');
const profile = require('../controllers/profile.controller');
const planner = require('../controllers/planner.controller');
const session = require('../controllers/session.controller');
const performance = require('../controllers/performance.controller');
const survey = require('../controllers/survey.controller');
const stats = require('../controllers/stats.controller');
const ai = require('../controllers/ai.controller');
const report = require('../controllers/report.controller');
const notification = require('../controllers/notification.controller');

// AUTH ROUTES
router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.post('/auth/verify', auth.verifyEmail);
router.post('/auth/forgot-password', auth.forgotPassword);
router.post('/auth/reset-password', auth.resetPassword);
router.get('/auth/me', authenticate, auth.getCurrentUser);

// PROFILE ROUTES
router.post('/profile', authenticate, profile.createProfile);
router.get('/profile', authenticate, profile.getProfile);
router.put('/profile', authenticate, profile.updateProfile);

// ADMIN PROFILE ROUTES
router.get('/profile/all', authenticate, authorize('ADMIN'), profile.getAllProfiles);
router.post('/profile/assign', authenticate, authorize('ADMIN'), profile.assignGroup);
router.post('/profile/assign-random', authenticate, authorize('ADMIN'), profile.assignRandomly);

// PLANNER ROUTES
// Group A
router.post('/planner/tasks', authenticate, planner.createTask);
router.get('/planner/tasks', authenticate, planner.getTasks);
router.put('/planner/tasks/:id', authenticate, planner.updateTask);
router.delete('/planner/tasks/:id', authenticate, planner.deleteTask);
// Group B
router.post('/planner/manual', authenticate, planner.createManualPlan);
router.get('/planner/manual', authenticate, planner.getManualPlans);
router.put('/planner/manual/:id', authenticate, planner.updateManualPlan);
router.delete('/planner/manual/:id', authenticate, planner.deleteManualPlan);

// STUDY SESSION ROUTES
router.post('/sessions', authenticate, session.logSession);
router.get('/sessions', authenticate, session.getSessions);
router.get('/sessions/summary', authenticate, session.getStudyHoursSummary);
router.delete('/sessions/:id', authenticate, session.deleteSession);

// ACADEMIC RECORD ROUTES
router.post('/performance', authenticate, performance.addRecord);
router.get('/performance', authenticate, performance.getRecords);
router.get('/performance/summary', authenticate, performance.getPerformanceSummary);
router.delete('/performance/:id', authenticate, performance.deleteRecord);

// SURVEY ROUTES
router.get('/surveys', authenticate, survey.getSurveysForStudent);
router.post('/surveys/submit', authenticate, survey.submitResponse);
// Admin Surveys
router.get('/surveys/admin', authenticate, authorize('ADMIN'), survey.adminGetSurveys);
router.post('/surveys/admin', authenticate, authorize('ADMIN'), survey.adminCreateSurvey);
router.put('/surveys/admin/:id', authenticate, authorize('ADMIN'), survey.adminEditSurvey);
router.get('/surveys/admin/responses', authenticate, authorize('ADMIN'), survey.adminGetResponses);

// STATS MODULE
router.get('/stats/research', authenticate, authorize('ADMIN'), stats.getResearchStatistics);

// AI MODULE
router.get('/ai/recommendations', authenticate, ai.getRecommendations);
router.post('/ai/schedule-builder', authenticate, ai.generateScheduleTimeline);

// REPORT EXPORT ROUTES
router.get('/reports', authenticate, report.getReportData);

// NOTIFICATION ROUTES
router.get('/notifications', authenticate, notification.getNotifications);
router.put('/notifications/read-all', authenticate, notification.markAllAsRead);
router.put('/notifications/:id/read', authenticate, notification.markAsRead);

module.exports = router;
