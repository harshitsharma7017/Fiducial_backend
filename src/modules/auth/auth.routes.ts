import {
  ERROR_CODES,
  ForgotPasswordRequestSchema,
  LoginRequestSchema,
  PASSWORD_RESET_CODE_MINUTES,
  PASSWORD_RESET_MAX_ATTEMPTS,
  ResetPasswordRequestSchema,
  LoginResponseSchema,
  CurrentUserSchema,
  PERMISSIONS,
  type CurrentUser,
} from '../../shared/index.ts';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import type { Env } from '../../config/env.ts';
import { documentRoute, errorResponses } from '../../lib/openapi.ts';
import { authenticate } from '../../middleware/auth.ts';
import {
  authenticatedAccess,
  currentUser,
  publicAccess,
} from '../../middleware/require-permission.ts';
import { route } from '../../middleware/validate.ts';
import { getUser } from '../users/users.service.ts';
import type { MailTransport } from '../mail/transport.ts';
import { login, recordLogout } from './auth.service.ts';
import { requestPasswordReset, resetPassword } from './password-reset.service.ts';

type AuthConfig = Pick<
  Env,
  | 'JWT_SECRET'
  | 'JWT_EXPIRES_IN_SECONDS'
  | 'LOGIN_RATE_LIMIT_MAX'
  | 'LOGIN_RATE_LIMIT_WINDOW_SECONDS'
>;

export function createAuthRouter(config: AuthConfig, transport: MailTransport): Router {
  const router = Router();

  // Per-IP limit on sign-in attempts, on top of the per-account lockout.
  // The store is in memory: use a shared store if the API runs as several instances.
  const loginLimiter = rateLimit({
    windowMs: config.LOGIN_RATE_LIMIT_WINDOW_SECONDS * 1000,
    limit: config.LOGIN_RATE_LIMIT_MAX,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        message: 'Too many sign-in attempts. Wait a few minutes and try again.',
        code: ERROR_CODES.RATE_LIMITED,
      });
    },
  });

  router.post(
    '/login',
    loginLimiter,
    publicAccess('sign-in'),
    route({ body: LoginRequestSchema }, async ({ body }, req, res) => {
      const result = await login(
        body,
        { requestId: req.requestId, ip: req.ip },
        { jwtSecret: config.JWT_SECRET, expiresInSeconds: config.JWT_EXPIRES_IN_SECONDS },
      );
      res.set('Cache-Control', 'no-store').json(result);
    }),
  );

  // Forgotten password: the same per-IP limit as sign-in.
  router.post(
    '/forgot-password',
    loginLimiter,
    publicAccess('asks for a password reset code by mail'),
    route({ body: ForgotPasswordRequestSchema }, ({ body }, req, res) => {
      requestPasswordReset(body.email, { requestId: req.requestId, ip: req.ip }, transport);
      res.status(204).end();
    }),
  );

  router.post(
    '/reset-password',
    loginLimiter,
    publicAccess('sets a new password with a mailed reset code'),
    route({ body: ResetPasswordRequestSchema }, async ({ body }, req, res) => {
      await resetPassword(body, { requestId: req.requestId, ip: req.ip });
      res.status(204).end();
    }),
  );

  const requireSession = authenticate({ jwtSecret: config.JWT_SECRET });

  router.get(
    '/me',
    requireSession,
    authenticatedAccess('the signed-in user’s own account and permissions'),
    route({}, async (_input, req, res) => {
      const user = currentUser(req);
      const me: CurrentUser = {
        ...(await getUser(user.id)),
        // Resolved from the active roles for this request; the API checks the same set.
        permissions: PERMISSIONS.filter((permission) => user.permissions.has(permission)),
      };
      res.set('Cache-Control', 'no-store').json(me);
    }),
  );

  router.post(
    '/logout',
    requireSession,
    authenticatedAccess('records the caller’s own sign-out'),
    route({}, async (_input, req, res) => {
      await recordLogout(currentUser(req), req.requestId);
      res.status(204).end();
    }),
  );

  return router;
}

documentRoute({
  method: 'post',
  path: '/api/v1/auth/login',
  tags: ['Auth'],
  summary: 'Sign in with email and password',
  description:
    'Returns a JWT access token for the Authorization: Bearer header. The same 401 is returned ' +
    'for an unknown email, an inactive user, a locked account and a wrong password. Five ' +
    'consecutive failures lock the account for 15 minutes. Rate limited per IP.',
  public: true,
  request: { body: { content: { 'application/json': { schema: LoginRequestSchema } } } },
  responses: {
    200: {
      description: 'Signed in',
      content: { 'application/json': { schema: LoginResponseSchema } },
    },
    ...errorResponses(400, 401, 429),
  },
});

documentRoute({
  method: 'post',
  path: '/api/v1/auth/forgot-password',
  tags: ['Auth'],
  summary: 'Mail a password reset code',
  description:
    `Mails a 6-digit code, valid ${PASSWORD_RESET_CODE_MINUTES} minutes, to an active user. ` +
    'The answer is the same for any email, so it does not reveal who has an account. 409 ' +
    'MAIL_DISABLED when mail is turned off. Rate limited per IP.',
  public: true,
  request: { body: { content: { 'application/json': { schema: ForgotPasswordRequestSchema } } } },
  responses: {
    204: { description: 'Code mailed, if the account exists' },
    ...errorResponses(400, 409, 429),
  },
});

documentRoute({
  method: 'post',
  path: '/api/v1/auth/reset-password',
  tags: ['Auth'],
  summary: 'Set a new password with a reset code',
  description:
    `A code allows ${PASSWORD_RESET_MAX_ATTEMPTS} tries and works once. A wrong, used or expired ` +
    'code gives the same 400 on `code`. The reset unlocks the account and signs out every ' +
    'earlier session. Rate limited per IP.',
  public: true,
  request: { body: { content: { 'application/json': { schema: ResetPasswordRequestSchema } } } },
  responses: { 204: { description: 'Password changed' }, ...errorResponses(400, 429) },
});

documentRoute({
  method: 'get',
  path: '/api/v1/auth/me',
  tags: ['Auth'],
  summary: 'The signed-in user',
  responses: {
    200: {
      description: 'Current user, with the permissions of their active roles',
      content: { 'application/json': { schema: CurrentUserSchema } },
    },
    ...errorResponses(401),
  },
});

documentRoute({
  method: 'post',
  path: '/api/v1/auth/logout',
  tags: ['Auth'],
  summary: 'Record a sign-out',
  description: 'Tokens are stateless: the client discards its token. The event is audited.',
  responses: { 204: { description: 'Signed out' }, ...errorResponses(401) },
});
