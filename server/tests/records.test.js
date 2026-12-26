import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { createGarage, signIn, startDatabase, stopDatabase } from './helpers.js';

let garage;
let manager;

beforeAll(async () => {
  await startDatabase();
  garage = await createGarage();
  manager = await signIn('manager@test.local');
});

afterAll(stopDatabase);

describe('login', () => {
  it('sets an httpOnly cookie, answers me and logs out', async () => {
    const agent = request.agent(app);
    const login = await agent
      .post('/api/auth/login')
      .send({ email: 'Sita@test.local', password: 'test-password' });
    expect(login.body).toMatchObject({ name: 'sita', role: 'MECHANIC' });
    expect(login.body.passwordHash).toBeUndefined();
    expect(login.headers['set-cookie'][0]).toContain('HttpOnly');
    expect((await agent.get('/api/auth/me')).status).toBe(200);
    await agent.post('/api/auth/logout');
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });

  it('gives one message for a wrong password and an unknown email', async () => {
    for (const email of ['manager@test.local', 'nobody@test.local']) {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email, password: 'wrong' });
      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('WRONG_LOGIN');
    }
  });
});

describe('records', () => {
  it('names the fields that are wrong', async () => {
    const response = await manager.post('/api/customers').send({ name: '', phone: 'abc' });
    expect(response.status).toBe(400);
    expect(Object.keys(response.body.error.fields)).toEqual(['name', 'phone']);
  });

  it('searches customers by name or phone and vehicles by registration', async () => {
    expect((await manager.get('/api/customers?search=hari')).body.items).toHaveLength(1);
    expect((await manager.get('/api/customers?search=984100')).body.items).toHaveLength(1);
    expect((await manager.get('/api/customers?search=.*')).body.items).toHaveLength(0);
    const byPlate = await manager.get('/api/customers?search=ba 12 cha');
    expect(byPlate.body.items[0].vehicles).toHaveLength(2);
    const found = await manager.get('/api/vehicles?search=ba2pa');
    expect(found.body.items.map((v) => v.registrationNo)).toEqual(['BA 2 PA 4561']);
    expect(found.body.items[0].customer.name).toBe('Hari Thapa');
  });

  it('refuses the same registration number twice, however it is spaced', async () => {
    const customer = garage.customer.id;
    const vehicle = { customer, type: 'BIKE', make: 'Honda', model: 'Shine' };
    const address = `/api/vehicles/${garage.car.id}`;
    for (const registrationNo of ['ba 2  pa 4561', 'BA2PA4561', 'BA-2-PA-4561']) {
      const added = await manager.post('/api/vehicles').send({ ...vehicle, registrationNo });
      const changed = await manager.put(address).send({ registrationNo });
      for (const response of [added, changed]) {
        expect(response.status).toBe(409);
        expect(response.body.error.fields.registrationNo).toContain('BA 2 PA 4561');
      }
    }
    // Its own number, and a number that only begins the same, are fine.
    const own = await manager.put(address).send({ registrationNo: 'BA12CHA 3456' });
    expect(own.status).toBe(200);
    const other = { ...vehicle, registrationNo: 'BA 2 PA 456' };
    const added = await manager.post('/api/vehicles').send(other);
    expect(added.status).toBe(201);
    await manager.delete(`/api/vehicles/${added.body._id}`);
    await manager.put(address).send({ registrationNo: 'BA 12 CHA 3456' });
  });

  it('refuses a part or service name that differs only in capitals or spaces', async () => {
    const part = { unit: 'piece', reorderLevel: 0, price: 100 };
    const service = { estimateMinutes: 10, requiredSkills: [], parts: [], labourPrice: 100 };
    for (const [address, body] of [
      ['/api/parts', { ...part, name: 'CLUTCH plate' }],
      ['/api/parts', { ...part, name: 'Clutch  plate' }],
      ['/api/services', { ...service, name: 'puncture  Repair', vehicleType: 'BIKE' }],
    ]) {
      const response = await manager.post(address).send(body);
      expect(response.status).toBe(409);
      expect(response.body.error.fields.name).toBeDefined();
    }
    // The same service for the other kind of vehicle is a different one.
    const other = { ...service, name: 'Puncture repair', vehicleType: 'CAR' };
    const added = await manager.post('/api/services').send(other);
    expect(added.status).toBe(201);
    await manager.delete(`/api/services/${added.body._id}`);
  });

  it('switches off a record in use and deletes one that is not', async () => {
    const used = await manager.delete(`/api/customers/${garage.customer.id}`);
    expect(used.body).toEqual({ deactivated: true });
    expect((await manager.get('/api/customers')).body.items).toHaveLength(0);
    await manager.put(`/api/customers/${garage.customer.id}`).send({ active: true });

    const fresh = await manager.post('/api/customers').send({ name: 'New', phone: '9800000000' });
    const removed = await manager.delete(`/api/customers/${fresh.body._id}`);
    expect(removed.body).toEqual({ deactivated: false });
  });

  it('will not switch off a part that a service uses', async () => {
    const address = `/api/parts/${garage.patch.id}`;
    for (const request of [manager.delete(address), manager.put(address).send({ active: false })]) {
      const response = await request;
      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('IN_USE');
    }
  });

  it('answers 4xx, not 500, when the request itself is wrong', async () => {
    const large = await manager.post('/api/customers').send({ name: 'a'.repeat(200000) });
    expect(large.status).toBe(413);
    expect((await manager.get('/api/customers/%E0%A4%A')).status).toBe(400);
  });

  it('refuses impossible numbers', async () => {
    const service = `/api/services/${garage.puncture.id}`;
    for (const [address, field] of [
      [service, 'estimateMinutes'],
      [service, 'labourPrice'],
      [`/api/parts/${garage.patch.id}`, 'reorderLevel'],
      ['/api/settings', 'diagnosisMinutes'],
    ]) {
      const response = await manager.put(address).send({ [field]: 2000000000 });
      expect(response.status).toBe(400);
      expect(response.body.error.fields[field]).toMatch(/^Enter /);
    }
  });

  it('adds stock and records the movement', async () => {
    const id = garage.patch.id;
    const part = await manager.post(`/api/parts/${id}/stock-in`).send({ quantity: 5 });
    expect(part.body).toMatchObject({ onHand: 15, reserved: 0, available: 15 });
    const movements = await manager.get(`/api/parts/${id}/movements`);
    expect(movements.body.items[0]).toMatchObject({ type: 'STOCK_IN', change: 5 });
  });

  it('creates a mechanic without ever returning the password hash', async () => {
    const response = await manager.post('/api/mechanics').send({
      name: 'Gopal',
      email: 'gopal@test.local',
      password: 'long-enough',
      skills: ['General', 'general'],
    });
    expect(response.status).toBe(201);
    expect(response.body.skills).toEqual(['general']);
    expect(response.body.passwordHash).toBeUndefined();
  });

  it('keeps the settings and refuses closing before opening', async () => {
    expect((await manager.get('/api/settings')).body).toMatchObject({ quickJobMax: 20 });
    const saved = await manager.put('/api/settings').send({ quickJobMax: 25 });
    expect(saved.body).toMatchObject({ quickJobMax: 25, longJobMin: 60 });
    const bad = await manager.put('/api/settings').send({ closeTime: '08:00' });
    expect(bad.status).toBe(400);
    expect(bad.body.error.fields.closeTime).toBeDefined();
  });

  it('refuses a quick job that is as long as a long one', async () => {
    const limits = async () => {
      const { quickJobMax, longJobMin } = (await manager.get('/api/settings')).body;
      return { quickJobMax, longJobMin };
    };
    const before = await limits();
    for (const change of [{ quickJobMax: 60 }, { longJobMin: 20 }]) {
      const response = await manager.put('/api/settings').send(change);
      expect(response.status).toBe(400);
      expect(response.body.error.fields.longJobMin).toMatch(/^A long job must be longer/);
    }
    expect(await limits()).toEqual(before);
  });

  it('answers in the error format for an unknown address and a broken id', async () => {
    for (const address of ['/api/nothing', '/api/customers/abc']) {
      const response = await manager.get(address);
      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('NOT_FOUND');
    }
  });
});
