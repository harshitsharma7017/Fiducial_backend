import { randomInt } from 'node:crypto';
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITIES,
  ERROR_CODES,
  PASSWORD_RESET_CODE_INVALID_MESSAGE,
  PASSWORD_RESET_CODE_MINUTES,
  PASSWORD_RESET_MAX_ATTEMPTS,
  type ResetPasswordRequest,
} from '../../shared/index.ts';
import { withTransaction } from '../../lib/db.ts';
import { conflict, validationError } from '../../lib/errors.ts';
import { writeAudit } from '../audit/audit.service.ts';
import { headerValue, type MailTransport } from '../mail/transport.ts';
import { UserModel } from '../users/user.model.ts';
import { hashPassword, verifyAgainstDummyHash, verifyPassword } from './password.ts';
import type { LoginContext } from './auth.service.ts';

// Forgotten password: a 6-digit code by mail, then the code and a new password. Neither step
// reveals whether an email has an account.

/**
 * Mails a reset code to an active user. Answers the same, at once, for any email: the code is
 * made and mailed after the answer, so timing reveals nothing either.
 */
export function requestPasswordReset(
  email: string,
  context: LoginContext,
  transport: MailTransport,
): void {
  if (transport.name === 'off' || !transport.from) {
    throw conflict(
      ERROR_CODES.MAIL_DISABLED,
      'Password reset by email is not available. Contact your administrator.',
    );
  }
  void sendCode(email, context, transport).catch(() => undefined);
}

async function sendCode(email: string, context: LoginContext, transport: MailTransport) {
  const user = await UserModel.findOne({ email }, { email: 1, name: 1, active: 1 }).lean();
  const audit = (after: Record<string, unknown>) =>
    writeAudit({
      action: AUDIT_ACTIONS.PASSWORD_RESET_REQUESTED,
      entity: AUDIT_ENTITIES.USER,
      entityId: user ? user._id.toHexString() : null,
      after: { email, ip: context.ip ?? null, ...after },
      requestId: context.requestId,
    });
  if (!user?.active) {
    await audit({ sent: false, reason: user ? 'INACTIVE' : 'UNKNOWN_USER' });
    return;
  }
  const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
  // A new code replaces any earlier one, with its tries.
  await UserModel.updateOne(
    { _id: user._id },
    {
      $set: {
        passwordReset: {
          codeHash: await hashPassword(code),
          expiresAt: new Date(Date.now() + PASSWORD_RESET_CODE_MINUTES * 60_000),
          attempts: 0,
        },
      },
    },
  );
  const name = headerValue(user.name);
  const sent = await transport.send({
    from: transport.from!,
    replyTo: null,
    to: [user.email],
    subject: 'Your password reset code',
    text: `Dear ${name},\n\nYour password reset code is ${code}. It is valid for ${PASSWORD_RESET_CODE_MINUTES} minutes.\n\nIf you did not ask to reset your password, ignore this mail: your password stays as it is.`,
    html: `<p>Dear ${escapeHtml(name)},</p><p>Your password reset code is <strong style="font-size:18px;letter-spacing:2px">${code}</strong>. It is valid for ${PASSWORD_RESET_CODE_MINUTES} minutes.</p><p>If you did not ask to reset your password, ignore this mail: your password stays as it is.</p>`,
    attachment: null,
  });
  await audit(sent.ok ? { sent: true } : { sent: false, reason: sent.reason });
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/**
 * Sets a new password with the mailed code. Every try counts against the code, the right one
 * included; a used, expired or exhausted code gives the same answer as a wrong one. The reset
 * also unlocks the account and signs out every earlier session.
 */
export async function resetPassword(
  input: ResetPasswordRequest,
  context: LoginContext,
): Promise<void> {
  const now = new Date();
  const invalid = () =>
    validationError(
      [{ location: 'body', path: 'code', message: PASSWORD_RESET_CODE_INVALID_MESSAGE }],
      PASSWORD_RESET_CODE_INVALID_MESSAGE,
    );
  // The try is counted before the code is checked, so parallel guesses cannot pass the limit.
  const user = await UserModel.findOneAndUpdate(
    {
      email: input.email,
      active: true,
      'passwordReset.expiresAt': { $gt: now },
      'passwordReset.attempts': { $lt: PASSWORD_RESET_MAX_ATTEMPTS },
    },
    { $inc: { 'passwordReset.attempts': 1 } },
    { projection: { passwordReset: 1 } },
  )
    .select('+passwordReset')
    .lean();
  if (!user?.passwordReset) {
    await verifyAgainstDummyHash(input.code);
    throw invalid();
  }
  if (!(await verifyPassword(user.passwordReset.codeHash, input.code))) throw invalid();

  const passwordHash = await hashPassword(input.password);
  await withTransaction(async (session) => {
    // Only while this code is still the pending one: a code works once.
    const result = await UserModel.updateOne(
      { _id: user._id, 'passwordReset.codeHash': user.passwordReset!.codeHash },
      {
        $set: {
          passwordHash,
          passwordReset: null,
          passwordChangedAt: now,
          failedLoginCount: 0,
          lockedUntil: null,
        },
      },
      { session },
    );
    if (result.modifiedCount === 0) throw invalid();
    await writeAudit(
      {
        userId: user._id.toHexString(),
        action: AUDIT_ACTIONS.PASSWORD_RESET,
        entity: AUDIT_ENTITIES.USER,
        entityId: user._id.toHexString(),
        after: { email: input.email, ip: context.ip ?? null },
        requestId: context.requestId,
      },
      session,
    );
  });
}
