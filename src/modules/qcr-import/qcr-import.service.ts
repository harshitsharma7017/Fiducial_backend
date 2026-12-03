import { Types } from 'mongoose';
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITIES,
  ERROR_CODES,
  QcrReadingSchema,
  type CreateFromQcrRequest,
  type ExistingPolicy,
  type GhiClaimYearInput,
  type QcrImport,
  type QcrImportLine,
  type QcrReading,
} from '../../shared/index.ts';
import { Decimal } from '../../lib/decimal.ts';
import { AppError, conflict, notFound, validationError } from '../../lib/errors.ts';
import { sortKey } from '../../lib/text.ts';
import { writeAudit } from '../audit/audit.service.ts';
import { ClientModel } from '../clients/client.model.ts';
import { putFile, readFile } from '../files/file-store.ts';
import { createCaseOf } from '../ghi/ghi-cases.service.ts';
import { GhiCaseModel } from '../ghi/ghi-case.model.ts';
import { userNames, nameOf } from '../ghi/ghi-common.ts';
import type { ExistingPolicySource } from '../proposals/existing-policy-source.ts';
import { createProposal, type Actor } from '../proposals/proposals.service.ts';
import { createWcCase } from '../wc/wc.service.ts';
import { QcrImportModel, type QcrImportDoc } from './qcr-import.model.ts';
import { emptyReading, type QcrReader } from './qcr-reader.ts';

// The QCR import (see shared/qcr-import.ts): upload and read, the register, and creating this
// year's renewal from the checked values. The renewal is created by each line's own service, so
// it is exactly the case the line's "new renewal" would make, with last year's figures added.

const importNotFound = () => notFound('QCR import not found');

/** How long a create in progress keeps a second one off the same import. */
const CREATE_LOCK_MS = 2 * 60 * 1000;

async function view(doc: QcrImportDoc): Promise<QcrImport> {
  const [users, client] = await Promise.all([
    userNames([doc.createdBy]),
    doc.clientId ? ClientModel.findById(doc.clientId, { name: 1 }).lean() : null,
  ]);
  return {
    id: doc._id.toHexString(),
    fileName: doc.fileName,
    status: doc.status,
    reading: doc.reading,
    client: client ? { id: client._id.toHexString(), name: client.name } : null,
    created: doc.created
      ? {
          line: doc.created.line,
          id: doc.created.id.toHexString(),
          reference: doc.created.reference,
        }
      : null,
    createdAt: doc.createdAt.toISOString(),
    createdBy: nameOf(users, doc.createdBy),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

async function load(id: string): Promise<QcrImportDoc> {
  const doc = await QcrImportModel.findById(id).lean();
  if (!doc) throw importNotFound();
  return doc;
}

/** The client the QCR names: by GSTIN, else by the same name. Null when none or several match. */
async function suggestedClient(reading: QcrReading): Promise<Types.ObjectId | null> {
  if (reading.client.gstin) {
    const byGstin = await ClientModel.findOne({ gstin: reading.client.gstin }, { _id: 1 }).lean();
    if (byGstin) return byGstin._id;
  }
  if (reading.client.name) {
    const byName = await ClientModel.find({ nameKey: sortKey(reading.client.name) }, { _id: 1 })
      .limit(2)
      .lean();
    if (byName.length === 1) return byName[0]!._id;
  }
  return null;
}

/**
 * Keeps the uploaded QCR and reads it. A reading service that fails does not lose the upload: the
 * import is kept with the reason, for the values to be typed on the review screen.
 */
export async function uploadQcr(
  file: { data: Buffer; contentType: string; fileName: string },
  reader: QcrReader,
  actor: Actor,
): Promise<QcrImport> {
  if (file.contentType !== 'application/pdf') {
    throw validationError([{ location: 'body', path: 'file', message: 'Upload the QCR as a PDF' }]);
  }
  const storageKey = await putFile('qcr-import', file.data, file.contentType, file.fileName);
  let reading: QcrReading;
  try {
    reading = await reader.read({ contentType: file.contentType, data: file.data });
  } catch (error) {
    if (!(error instanceof AppError)) throw error;
    reading = emptyReading(`The QCR could not be read: ${error.message} Enter the values by hand.`);
  }
  reading = QcrReadingSchema.parse(reading);
  const userId = new Types.ObjectId(actor.id);
  const doc = await QcrImportModel.create({
    fileName: file.fileName,
    storageKey,
    contentType: file.contentType,
    status: 'READ',
    reading,
    clientId: await suggestedClient(reading),
    created: null,
    creatingSince: null,
    createdBy: userId,
    updatedBy: userId,
  });
  await writeAudit({
    userId: actor.id,
    action: AUDIT_ACTIONS.QCR_IMPORT_READ,
    entity: AUDIT_ENTITIES.QCR_IMPORT,
    entityId: doc._id.toHexString(),
    before: null,
    after: { fileName: file.fileName, line: reading.line, reader: reading.reader },
    requestId: actor.requestId,
  });
  return view(doc.toObject());
}

/** The register, newest first. */
export async function listQcrImports(): Promise<{ items: QcrImport[] }> {
  const docs = await QcrImportModel.find().sort({ createdAt: -1, _id: -1 }).limit(500).lean();
  return { items: await Promise.all(docs.map(view)) };
}

export async function getQcrImport(id: string): Promise<QcrImport> {
  return view(await load(id));
}

export async function qcrImportFile(
  id: string,
): Promise<{ data: Buffer; contentType: string; fileName: string }> {
  const doc = await load(id);
  return { data: await readFile(doc), contentType: doc.contentType, fileName: doc.fileName };
}

export async function discardQcrImport(id: string, actor: Actor): Promise<QcrImport> {
  const doc = await QcrImportModel.findOneAndUpdate(
    { _id: id, status: 'READ' },
    { $set: { status: 'DISCARDED', updatedBy: new Types.ObjectId(actor.id) } },
    { returnDocument: 'after' },
  ).lean();
  if (!doc) {
    await load(id);
    throw conflict(ERROR_CODES.CONFLICT, 'Only an import still to review can be discarded.');
  }
  await writeAudit({
    userId: actor.id,
    action: AUDIT_ACTIONS.QCR_IMPORT_DISCARDED,
    entity: AUDIT_ENTITIES.QCR_IMPORT,
    entityId: id,
    before: { status: 'READ' },
    after: { status: 'DISCARDED' },
    requestId: actor.requestId,
  });
  return view(doc);
}

const sum = (values: readonly string[]) =>
  values.reduce((total, value) => total.plus(value), new Decimal(0));

/** Last year's Property policy as checked: the renewal's Existing column. */
export function existingPolicyOf(
  body: CreateFromQcrRequest,
  fileName: string,
): Omit<ExistingPolicy, 'fetchedAt'> {
  const { existing } = body;
  const sections = existing.sections.map((section) => ({
    code: section.code,
    sumInsured: section.sumInsured,
    premium: section.premium,
  }));
  // Fire lines without a Fire total: the total is the lines' sum.
  if (!sections.some((section) => section.code === 'FIRE') && existing.fireLines.length > 0) {
    sections.unshift({
      code: 'FIRE',
      sumInsured: sum(existing.fireLines.map((line) => line.sumInsured)).toFixed(),
      premium: null,
    });
  }
  return {
    source: `QCR import (${fileName})`.slice(0, 200),
    insurer: existing.insurer,
    policyNumber: existing.policyNumber ?? '',
    product: existing.product,
    periodStart: existing.periodStart,
    periodEnd: existing.periodEnd,
    sections,
    fireLines: existing.fireLines.map((line) => ({
      group: line.group,
      sumInsured: line.sumInsured,
    })),
    totalSumInsured: sum(sections.map((section) => section.sumInsured)).toFixed(),
    netPremium: existing.netPremium,
    gst: existing.gst,
    totalPremium: existing.totalPremium,
  };
}

/** "2025-26" for a policy year starting in 2025. */
function policyYearOf(start: string | null): string | null {
  if (!start) return null;
  const year = Number(start.slice(0, 4));
  return `${year}-${String((year + 1) % 100).padStart(2, '0')}`;
}

/** Last year's premium and lives as the first previous-year row of an EB Data Sheet. */
function claimYearOf(body: CreateFromQcrRequest): GhiClaimYearInput | null {
  const policyYear = policyYearOf(body.existing.periodStart);
  if (!policyYear) return null;
  return {
    policyYear,
    insurer: body.existing.insurer,
    livesCovered: body.existing.lives,
    premium: body.existing.netPremium,
    claimsPaid: null,
    claimsOutstanding: null,
    claimCount: null,
  };
}

async function createRenewal(
  body: CreateFromQcrRequest,
  doc: QcrImportDoc,
  actor: Actor,
  options: { defaultGstRatePercent: string },
): Promise<{ line: QcrImportLine; id: string; reference: string }> {
  const { existing } = body;
  if (body.line === 'PROPERTY') {
    const policy = existingPolicyOf(body, doc.fileName);
    const policySource: ExistingPolicySource = {
      latest: () => Promise.resolve({ status: 'FOUND', policy }),
    };
    const record = await createProposal(
      {
        type: 'EXISTING',
        clientId: body.clientId,
        locationIds: body.locationIds,
        policyStart: body.policyStart,
        policyEnd: body.policyEnd,
        dueDate: body.dueDate,
      },
      actor,
      { defaultGstRatePercent: options.defaultGstRatePercent, policySource },
    );
    return { line: 'PROPERTY', id: record.id, reference: record.reference };
  }
  if (body.line === 'WC') {
    const record = await createWcCase({ clientId: body.clientId, type: 'RENEWAL' }, actor, {
      defaultGstRatePercent: options.defaultGstRatePercent,
      expiring: {
        policyYear: policyYearOf(existing.periodStart),
        policyNumber: existing.policyNumber,
        insurer: existing.insurer,
        persons: existing.lives,
        sumInsured: existing.sumInsured,
        premiumInclGst: existing.totalPremium,
        coverageOption: null,
        claimAmount: null,
        changes: null,
      },
    });
    return { line: 'WC', id: record.id, reference: record.reference };
  }
  const created = await createCaseOf(
    body.line,
    {
      type: 'RENEWAL',
      clientId: body.clientId,
      policyStart: body.policyStart,
      policyEnd: body.policyEnd,
      dueDate: body.dueDate,
      existingInsurer: existing.insurer,
      existingPolicyNumber: existing.policyNumber,
    },
    actor,
    options,
  );
  // A renewal needs last year's premium and claims: the QCR gives the premium and lives.
  const claim = claimYearOf(body);
  await GhiCaseModel.updateOne(
    { _id: created.id },
    {
      ...(claim ? { $set: { 'requirements.claims': [claim] } } : {}),
      $push: {
        activity: {
          at: new Date(),
          actorId: new Types.ObjectId(actor.id),
          message: `Created from the QCR import of ${doc.fileName}${existing.policyNumber ? `; last year’s policy ${existing.policyNumber}` : ''} with ${existing.insurer}`,
        },
      },
    },
  );
  return { line: body.line, id: created.id, reference: created.reference };
}

/**
 * Creates this year's renewal from a checked import, once: the import is held while the renewal
 * is created, so a second click cannot create a second one.
 */
export async function createFromQcrImport(
  id: string,
  body: CreateFromQcrRequest,
  actor: Actor,
  options: { defaultGstRatePercent: string },
): Promise<QcrImport> {
  const userId = new Types.ObjectId(actor.id);
  const held = await QcrImportModel.findOneAndUpdate(
    {
      _id: id,
      status: 'READ',
      // A create that died half-way (a restart) holds it no longer than CREATE_LOCK_MS.
      $or: [
        { creatingSince: null },
        { creatingSince: { $lt: new Date(Date.now() - CREATE_LOCK_MS) } },
      ],
    },
    { $set: { creatingSince: new Date(), updatedBy: userId } },
    { returnDocument: 'after' },
  ).lean();
  if (!held) {
    const doc = await load(id);
    throw conflict(
      ERROR_CODES.CONFLICT,
      doc.status === 'CREATED'
        ? `A renewal was already created from this QCR (${doc.created?.reference ?? ''}).`
        : doc.status === 'DISCARDED'
          ? 'This import was discarded.'
          : 'The renewal is being created from this QCR; refresh in a moment.',
    );
  }
  let created: { line: QcrImportLine; id: string; reference: string };
  try {
    created = await createRenewal(body, held, actor, options);
  } catch (error) {
    await QcrImportModel.updateOne({ _id: id }, { $set: { creatingSince: null } });
    throw error;
  }
  const doc = await QcrImportModel.findOneAndUpdate(
    { _id: id },
    {
      $set: {
        status: 'CREATED',
        clientId: new Types.ObjectId(body.clientId),
        created: {
          line: created.line,
          id: new Types.ObjectId(created.id),
          reference: created.reference,
        },
        creatingSince: null,
        updatedBy: userId,
      },
    },
    { returnDocument: 'after' },
  ).lean();
  if (!doc) throw importNotFound();
  await writeAudit({
    userId: actor.id,
    action: AUDIT_ACTIONS.QCR_IMPORT_CREATED,
    entity: AUDIT_ENTITIES.QCR_IMPORT,
    entityId: id,
    before: { status: 'READ' },
    after: { status: 'CREATED', line: created.line, reference: created.reference },
    requestId: actor.requestId,
  });
  return view(doc);
}
