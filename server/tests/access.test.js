// Spec test 12: a mechanic cannot call manager endpoints or act on another mechanic's job.
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { createGarage, signIn, startDatabase, stopDatabase } from './helpers.js';

const ID = '0123456789abcdef01234567';

const RECORDS = ['customers', 'vehicles', 'services', 'mechanics'];
const MANAGER_ONLY = [
  ...RECORDS.flatMap((name) => [
    ['get', `/api/${name}`],
    ['get', `/api/${name}/${ID}`],
    ['post', `/api/${name}`],
    ['put', `/api/${name}/${ID}`],
    ['delete', `/api/${name}/${ID}`],
  ]),
  ['get', '/api/jobs'],
  ['post', '/api/jobs'],
  ['post', '/api/jobs/preview'],
  ['post', `/api/jobs/${ID}/approve`],
  ['post', `/api/jobs/${ID}/decline`],
  ['post', `/api/jobs/${ID}/cancel`],
  ['get', `/api/parts/${ID}`],
  ['post', '/api/parts'],
  ['put', `/api/parts/${ID}`],
  ['delete', `/api/parts/${ID}`],
  ['post', `/api/parts/${ID}/stock-in`],
  ['get', `/api/parts/${ID}/movements`],
  ['get', '/api/settings'],
  ['put', '/api/settings'],
  ['get', '/api/bills'],
  ['post', '/api/bills'],
  ['get', `/api/bills/${ID}`],
  ['post', `/api/bills/${ID}/pay`],
  ['get', '/api/dashboard'],
];
// The manager does not do the mechanic's work.
const MECHANIC_ONLY = ['start', 'done', 'diagnosis'].map((action) => [
  'post',
  `/api/jobs/${ID}/${action}`,
]);
// Open to both roles.
const SIGNED_IN = [
  ['get', '/api/auth/me'],
  ['get', '/api/parts'],
  ['get', '/api/skills'],
];

let mechanic;

beforeAll(async () => {
  await startDatabase();
  await createGarage();
  mechanic = await signIn('sita@test.local');
});

afterAll(stopDatabase);

describe('access', () => {
  it.each([...MANAGER_ONLY, ...MECHANIC_ONLY, ...SIGNED_IN, ['get', `/api/jobs/${ID}`]])('%s %s needs a sign-in', async (method, address) => {
    const response = await request(app)[method](address);
    expect(response.status).toBe(401);
  });

  it.each(MANAGER_ONLY)('%s %s is refused to a mechanic', async (method, address) => {
    const response = await mechanic[method](address);
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('NOT_ALLOWED');
  });

  it.each(MECHANIC_ONLY)('%s %s is refused to the manager', async (method, address) => {
    const manager = await signIn('manager@test.local');
    expect((await manager[method](address)).status).toBe(403);
  });

  it('shows a mechanic the parts without prices or money figures', async () => {
    const response = await mechanic.get('/api/parts');
    expect(response.status).toBe(200);
    expect(response.body.items[0]).toEqual({
      _id: expect.any(String),
      name: expect.any(String),
      unit: 'piece',
      available: expect.any(Number),
    });
  });
});
