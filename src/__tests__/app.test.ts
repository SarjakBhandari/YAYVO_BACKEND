// src/__tests__/app.test.ts
import request from 'supertest';
import express from 'express';

describe('app', () => {
  let corsOptions: any;

  beforeEach(() => {
    jest.resetModules();
    corsOptions = undefined;
    jest.doMock('../config', () => ({
      __esModule: true,
      CORS_DOMAIN_FIRST: 'https://a',
      CORS_DOMAIN_SECOND: 'https://b',
      CORS_DOMAIN_THIRD: 'https://yayvo-web.bhandarisarjak.workers.dev',
    }));
    const corsMock = jest.fn((opts: any) => {
      corsOptions = opts;
      return (_req: express.Request, _res: express.Response, next: express.NextFunction) => next();
    });
    jest.doMock('cors', () => corsMock);

    const makeRouter = (name: string) => {
      const r = express.Router();
      r.get('/test', (_req, res) => res.json({ ok: `${name}-test` }));
      r.get('/error', (_req, _res, next) => next(new Error(`${name}-boom`)));
      return r;
    };

    jest.doMock('../routes/auth.route', () => makeRouter('auth'));
    jest.doMock('../routes/consumer.route', () => makeRouter('consumer'));
    jest.doMock('../routes/retailer.route', () => makeRouter('retailer'));
    jest.doMock('../routes/admin.routes', () => makeRouter('admin'));
  });

  it('registers cors and routes and error handler', async () => {
    const app = require('../app').default;
    const res = await request(app).get('/api/auth/test');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: 'auth-test' });

    const err = await request(app).get('/api/auth/error');
    expect(err.status).toBe(500);
    expect(err.body).toEqual({ success: false, message: 'auth-boom' });

  });

  it('allows the deployed frontend origin through CORS', () => {
    require('../app');
    let allowed: boolean | undefined;
    let error: Error | null | undefined;

    corsOptions.origin(
      'https://yayvo-web.bhandarisarjak.workers.dev',
      (originError: Error | null, originAllowed: boolean) => {
        error = originError;
        allowed = originAllowed;
      },
    );

    expect(error).toBeNull();
    expect(allowed).toBe(true);
  });
});
