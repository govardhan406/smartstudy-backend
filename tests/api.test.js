const request = require('supertest');
const app = require('../src/app');

// Mock prisma database config
jest.mock('../src/config/db', () => {
  return {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    studentProfile: {
      findMany: jest.fn(),
    },
    researchGroup: {
      upsert: jest.fn(),
    }
  };
});

describe('API Routing and Endpoints Integration', () => {
  
  describe('GET /api/health', () => {
    test('responds with status OK and JSON content', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(response.body.status).toBe('OK');
      expect(response.body).toHaveProperty('timestamp');
    });
  });

  describe('Authentication Endpoint Validation (Fallback / Error states)', () => {
    test('POST /api/auth/login with missing parameters returns 400', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: '' })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    test('POST /api/auth/register with missing parameters returns 400', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: '', password: '' })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });
});
