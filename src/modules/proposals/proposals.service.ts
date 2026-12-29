import { continuesPolicy } from '../../shared/case-types.ts';
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITIES,
  ERROR_CODES,
  OTHER_SECTIONS,
  OTHER_SECTION_LABELS,
  PROPOSAL_STAGES,
  PROPOSAL_STAGE_LABELS,
  ADDON_LIST_LABELS,
  casePermission,
  type CaseLine,
  SUM_INSURED_LINES,
  formatDate,
  formatRupeesShort,
  hasBasis,
  hasExistingFigures,
  hasRfq,
  isAnnexureSection,
  occupancyCoverDefaults,
  wholeRupees,
  DEFAULT_PRINT_OPTIONS,
  NO_RFQ_EDITS,
  isAwaitingResponse,
  type AuditAction,
  type DataSheetVersionsResponse,
  type InsurerStatus,
  type CreateProposalRequest,
  type ExistingPolicyLookup,
  type MoveProposalStageRequest,
  type OtherSection,
  type ProposalOwnersResponse,
  type DataSheetImport,
  type FloaterImport,
  type ExistingOcr,
  type DataSheetInput,
  type MarkRfqSentRequest,
  type Paginated,
  type ProposalListQuery,
  type ProposalRecord,
  type ProposalStage,
  type Role,
  type SetProposalInsurersRequest,
} from '../../shared/index.ts';
import { Types, type QueryFilter, type mongo } from 'mongoose';
import { withTransaction } from '../../lib/db.ts';
import { Decimal, toDecimal128 } from '../../lib/decimal.ts';
import { istDay } from '../../lib/ist-day.ts';
import { conflict, notFound, validationError, type AppError } from '../../lib/errors.ts';
import { writeAudit } from '../audit/audit.service.ts';
import { ClientApprovalModel } from '../client-approval/client-approval.model.ts';
import { PlacementSlipModel } from '../placement-slip/placement-slip.model.ts';
import { QcrModel } from '../qcr/qcr.model.ts';
import { QuoteModel } from '../quotes/quote.model.ts';
import { ClientLocationModel } from '../clients/client-location.model.ts';
import { ClientModel } from '../clients/client.model.ts';
import { catalogItems, taxRatePercentOn } from '../catalog/catalog.service.ts';
import { InsurerModel } from '../insurers/insurer.model.ts';
import { usersWithPermission } from '../roles/roles.service.ts';
import { UserModel } from '../users/user.model.ts';
import type { ExistingPolicyResult, ExistingPolicySource } from './existing-policy-source.ts';
import {
  dataSheetVersion,
  dataSheetVersions,
  keepDataSheetVersion,
  sheetFieldsOf,
} from '../data-sheet-versions/data-sheet-versions.ts';
import { approvedRfq, rfqFingerprint } from '../rfq/rfq-approval.ts';
import { readDataSheetWorkbook } from './data-sheet-import.ts';
import { readFloaterLocations } from './floater-import.ts';
import type { ExistingOcrReader } from './existing-ocr-reader.ts';
import { loadContext, toProposalAuditView, toProposalRecord } from './proposals.mapper.ts';
import {
  CounterModel,
  ProposalModel,
  type ExistingFiguresDoc,
  type ExistingPolicyDoc,
  type ProposalDoc,
} from './proposal.model.ts';

export interface Actor {
  id: string;
  requestId: string | null;
  /**
   * A1: the actor's roles at the time of the action, snapshotted onto audit and timeline entries
   * so a later role change never misrepresents the role held when the action occurred. Optional
   * for backward compatibility; historical entries without it fall back to the user's roles now.
   */
  roles?: readonly Role[];
}

const money = (value: string | null) => (value === null ? null : toDecimal128(value));

/**
 * A1: a proposal timeline entry with the actor's role snapshot. Use at every activity `$push` for
 * an approve / send / edit event so the role shown is the one held when the action occurred.
 */
export function activityEntry(
  actor: Actor,
  at: Date,
  message: string,
): { at: Date; actorId: Types.ObjectId; actorRoles: string[] | undefined; message: string } {
  return {
    at,
    actorId: new Types.ObjectId(actor.id),
    actorRoles: actor.roles && actor.roles.length > 0 ? [...actor.roles] : undefined,
    message,
  };
}

/** A1: the actor's role snapshot for an audit entry (undefined when the actor carries no roles). */
export function actorRolesOf(actor: Actor): string[] | undefined {
  return actor.roles && actor.roles.length > 0 ? [...actor.roles] : undefined;
}

function proposalNotFound(): AppError {
  return notFound('Proposal not found');
}

function locked(): AppError {
  return conflict(
    ERROR_CODES.PROPOSAL_LOCKED,
    'This case is placed, so its Data Sheet can no longer change.',
  );
}

/** A closed or placed case changes no more; any other, also after its RFQ has gone out, does. */
function assertSheetOpen(doc: Pick<ProposalDoc, 'stage'>): void {
  if (doc.stage === 'CLOSED') throw closed();
  if (doc.stage === 'PLACED') throw locked();
}

export function closed(): AppError {
  return conflict(ERROR_CODES.PROPOSAL_LOCKED, 'This case is closed.');
}

/**
 * Active staff who can be assigned a case of the line of business, by name: those whose active
 * roles may edit its cases.
 */
export async function listOwners(line: CaseLine = 'PROPERTY'): Promise<ProposalOwnersResponse> {
  const users = await UserModel.find(await usersWithPermission(casePermission(line, 'edit')), {
    name: 1,
    email: 1,
  })
    .sort({ name: 1 })
    .lean();
  return {
    items: users.map((user) => ({
      id: user._id.toHexString(),
      name: user.name,
      email: user.email,
    })),
  };
}

/** Last year's policy from the policy software, as stored on a renewal. */
function snapshotOf(result: ExistingPolicyResult, at: Date): ExistingPolicyDoc | null {
  if (result.status !== 'FOUND') return null;
  const policy = result.policy;
  return {
    source: policy.source,
    fetchedAt: at,
    insurer: policy.insurer,
    policyNumber: policy.policyNumber,
    product: policy.product,
    periodStart: policy.periodStart,
    periodEnd: policy.periodEnd,
    sections: policy.sections.map((section) => ({
      code: section.code,
      sumInsured: toDecimal128(section.sumInsured),
      premium: money(section.premium),
    })),
    fireLines: policy.fireLines.map((line) => ({
      group: line.group,
      sumInsured: toDecimal128(line.sumInsured),
    })),
    totalSumInsured: toDecimal128(policy.totalSumInsured),
    netPremium: money(policy.netPremium),
    gst: money(policy.gst),
    totalPremium: money(policy.totalPremium),
  };
}

function lookupOf(
  result: ExistingPolicyResult,
  at: Date,
): NonNullable<ProposalDoc['existingPolicyLookup']> {
  return {
    status: result.status,
    message: result.status === 'FOUND' ? null : result.message,
    checkedAt: at,
  };
}

/**
 * A renewal starts from last year's figures: every other section the policy had is included,
 * with Proposed 1 and 2 left blank so the team fills in the new figures (renewal and roll-on
 * only; the existing figures appear in the Existing column for reference).
 */
function sectionsFrom(snapshot: ExistingPolicyDoc | null): ProposalDoc['sections'] {
  if (!snapshot) return [];
  return snapshot.sections.flatMap((section) =>
    (OTHER_SECTIONS as readonly string[]).includes(section.code) &&
    section.sumInsured.toString() !== '0'
      ? [
          {
            code: section.code as OtherSection,
            included: true,
            proposed1: null,
            proposed2: null,
          },
        ]
      : [],
  );
}

/**
 * The covers a new case starts with (occupancy cover defaults master): the sections and Fire
 * add-ons set for the occupancies of its locations (a location's own, else the client's). Sections
 * switched off in the section master are left out. Empty when the master has no row for them.
 */
async function occupancyStart(clientTacCodes: readonly string[], locationIds: readonly string[]) {
  const [rows, sections, locations] = await Promise.all([
    catalogItems('occupancy-defaults'),
    catalogItems('sections'),
    ClientLocationModel.find(
      { _id: { $in: locationIds.map((id) => new Types.ObjectId(id)) } },
      { occupancy: 1 },
    ).lean(),
  ]);
  const main = clientTacCodes.slice(0, 1);
  const codes = locations.length
    ? [
        ...new Set(
          locations.flatMap((location) =>
            location.occupancy ? [location.occupancy.tacCode] : main,
          ),
        ),
      ]
    : [...clientTacCodes];
  const start = occupancyCoverDefaults(rows, codes, sections);
  const off = new Set(sections.filter((section) => !section.active).map((section) => section.code));
  return { ...start, sections: start.sections.filter((code) => !off.has(code)) };
}

/** The activity line for the covers a case started with, or null when it started blank. */
function occupancyStartMessage(start: Awaited<ReturnType<typeof occupancyStart>>): string | null {
  if (start.used.length === 0) return null;
  const answered = (required: boolean) =>
    start.fireCovers.filter((cover) => cover.required === required).map((cover) => cover.name);
  const parts = [
    start.sections.length > 0
      ? `${start.sections.map((code) => OTHER_SECTION_LABELS[code]).join(', ')} ticked`
      : null,
    answered(true).length > 0 ? `Fire: ${answered(true).join(', ')} required` : null,
    answered(false).length > 0 ? `${answered(false).join(', ')} not required` : null,
  ].filter(Boolean);
  const occupancies = start.used
    .map((row) => (row.occupancy ? `${row.tacCode} ${row.occupancy}` : row.tacCode))
    .join('; ');
  return `Covers started from the occupancy cover defaults for ${occupancies}${parts.length ? `: ${parts.join('; ')}` : ''}`;
}

/** A renewal's sections from last year, then the occupancy's other sections ticked and blank. */
function withStartSections(
  sections: ProposalDoc['sections'],
  codes: readonly OtherSection[],
): ProposalDoc['sections'] {
  const have = new Set(sections.map((section) => section.code));
  return [
    ...sections,
    ...codes
      .filter((code) => !have.has(code))
      .map((code) => ({ code, included: true, proposed1: null, proposed2: null })),
  ];
}

/** What the policy software has for a client, for the New proposal screen. Nothing is saved. */
export async function lastPolicyOf(
  clientId: string,
  source: ExistingPolicySource,
): Promise<ExistingPolicyLookup> {
  const client = await ClientModel.findById(clientId, { name: 1, gstin: 1 }).lean();
  if (!client) throw notFound('Client not found');
  const result = await source.latest({ gstin: client.gstin, clientName: client.name });
  const at = new Date();
  return {
    status: result.status,
    policy: result.status === 'FOUND' ? { ...result.policy, fetchedAt: at.toISOString() } : null,
    message: result.status === 'FOUND' ? null : result.message,
    checkedAt: at.toISOString(),
  };
}

export async function recordOf(doc: ProposalDoc): Promise<ProposalRecord> {
  return toProposalRecord(doc, await loadContext([doc]));
}

/** The year in India, for references such as PRP-2026-0001. */
function istYear(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric' }).format(
    now,
  );
}

async function nextReference(session: mongo.ClientSession): Promise<string> {
  const year = istYear(new Date());
  const counter = await CounterModel.findOneAndUpdate(
    { _id: `proposal-${year}` },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after', session },
  ).lean();
  return `PRP-${year}-${String(counter?.seq ?? 1).padStart(4, '0')}`;
}

/** Every location must be one of the client's risk locations. */
async function assertClientLocations(
  clientId: Types.ObjectId,
  locationIds: readonly string[],
  path: string,
): Promise<void> {
  if (locationIds.length === 0) return;
  const found = await ClientLocationModel.countDocuments({
    _id: { $in: locationIds.map((id) => new Types.ObjectId(id)) },
    clientId,
  });
  if (found !== new Set(locationIds).size) {
    throw validationError([
      { location: 'body', path, message: "Choose risk locations from this client's locations" },
    ]);
  }
}

/** The record of a just-updated case, with its stored stage kept in step (same transaction). */
export async function keepStage(
  updated: ProposalDoc,
  session: mongo.ClientSession,
): Promise<ProposalRecord> {
  const record = await recordOf(updated);
  if (record.stage !== updated.stage) {
    await ProposalModel.updateOne(
      { _id: updated._id },
      { $set: { stage: record.stage } },
      { session },
    );
  }
  return record;
}

/**
 * Moves a case forward to a stage when the work reaches it (a quote recorded, the QCR approved,
 * the client approval recorded, the slip sent, the policy recorded), in the caller's transaction.
 * A case already at or past the stage, or closed, is left as it is: stages never go back.
 */
export async function advanceStageTo(
  proposalId: Types.ObjectId,
  target: ProposalStage,
  session: mongo.ClientSession,
): Promise<void> {
  const doc = await ProposalModel.findById(proposalId).session(session).lean();
  if (!doc || doc.stage === 'CLOSED') return;
  if (PROPOSAL_STAGES.indexOf(doc.stage) >= PROPOSAL_STAGES.indexOf(target)) return;
  const updated = await ProposalModel.findByIdAndUpdate(
    proposalId,
    { $set: { stageOverride: target } },
    { returnDocument: 'after', session },
  ).lean();
  if (updated) await keepStage(updated, session);
}

/**
 * Where a change applies: `guard` narrows the update (it fails with `changed()` when the case no
 * longer matches), and `arrayFilters` serve dotted paths such as insurers.$[target].status.
 */
export interface SaveTarget {
  guard?: Record<string, unknown>;
  arrayFilters?: Record<string, unknown>[];
  changed?: () => AppError;
  /** Work of the same transaction, once the change is made. */
  also?: (session: mongo.ClientSession) => Promise<void>;
}

/** Saves the change, keeps the stored stage in step, and writes the audit entry. */
export async function saveWith(
  doc: ProposalDoc,
  set: Partial<ProposalDoc> & Record<string, unknown>,
  activity: string | null,
  action: AuditAction,
  actor: Actor,
  before: ProposalRecord | null,
  target: SaveTarget = {},
): Promise<ProposalRecord> {
  return withTransaction(async (session) => {
    const update: Record<string, unknown> = {
      $set: { ...set, updatedBy: new Types.ObjectId(actor.id) },
    };
    if (activity) {
      update.$push = {
        activity: { at: new Date(), actorId: new Types.ObjectId(actor.id), message: activity },
      };
    }
    const updated = await ProposalModel.findOneAndUpdate(
      { ...target.guard, _id: doc._id },
      update,
      {
        returnDocument: 'after',
        runValidators: true,
        session,
        ...(target.arrayFilters ? { arrayFilters: target.arrayFilters } : {}),
      },
    ).lean();
    if (!updated) throw target.changed && target.guard ? target.changed() : proposalNotFound();
    await target.also?.(session);
    const record = await keepStage(updated, session);
    await writeAudit(
      {
        userId: actor.id,
        action,
        entity: AUDIT_ENTITIES.PROPOSAL,
        entityId: record.id,
        before: before ? toProposalAuditView(before) : null,
        after: toProposalAuditView(record),
        requestId: actor.requestId,
      },
      session,
    );
    return record;
  });
}

export async function loadDoc(id: string): Promise<ProposalDoc> {
  const doc = await ProposalModel.findById(id).lean();
  if (!doc) throw proposalNotFound();
  return doc;
}

/** New proposals, newest first. The cursor is the last proposal's id. */
export async function listProposals(query: ProposalListQuery): Promise<Paginated<ProposalRecord>> {
  const filter: QueryFilter<ProposalDoc> = {};
  if (query.type) filter.type = query.type;
  if (query.stage) filter.stage = query.stage;
  if (query.clientId) filter.clientId = new Types.ObjectId(query.clientId);
  if (query.cursor) filter._id = { $lt: new Types.ObjectId(query.cursor) };
  // Live cases unless the Deleted bin is asked for (the model leaves the bin out by default).
  if (query.deleted) filter.deleted = { $ne: null };
  const docs = await ProposalModel.find(filter)
    .sort({ _id: -1 })
    .limit(query.limit + 1)
    .lean();
  const page = docs.slice(0, query.limit);
  const context = await loadContext(page);
  const last = page.at(-1);
  return {
    items: page.map((doc) => toProposalRecord(doc, context)),
    nextCursor: docs.length > query.limit && last ? last._id.toHexString() : null,
  };
}

export async function getProposal(id: string): Promise<ProposalRecord> {
  return recordOf(await loadDoc(id));
}

/**
 * Moves a case to the Deleted bin: it is kept, with all its quotes, QCR, approvals and slip, but
 * left out of every list and refused by every action until an Admin restores it. Audited.
 */
export async function deleteProposal(id: string, actor: Actor): Promise<ProposalRecord> {
  const doc = await loadDoc(id);
  return saveWith(
    doc,
    { deleted: { at: new Date(), by: new Types.ObjectId(actor.id) } },
    'Moved to the Deleted bin',
    AUDIT_ACTIONS.PROPOSAL_DELETED,
    actor,
    await recordOf(doc),
    { guard: { deleted: null } },
  );
}

/** Takes a case out of the Deleted bin, as it was. Audited. */
export async function restoreProposal(id: string, actor: Actor): Promise<ProposalRecord> {
  const doc = await ProposalModel.findOne({
    _id: new Types.ObjectId(id),
    deleted: { $ne: null },
  }).lean();
  if (!doc) throw notFound('No case with this id is in the Deleted bin');
  return saveWith(
    doc,
    { deleted: null },
    'Restored from the Deleted bin',
    AUDIT_ACTIONS.PROPOSAL_RESTORED,
    actor,
    await recordOf(doc),
    { guard: { deleted: { $ne: null } } },
  );
}

export async function createProposal(
  input: CreateProposalRequest,
  actor: Actor,
  options: { defaultGstRatePercent: string; policySource: ExistingPolicySource },
): Promise<ProposalRecord> {
  const client = await ClientModel.findById(input.clientId, {
    name: 1,
    gstin: 1,
    otherGstins: 1,
    occupancy: 1,
    otherOccupancies: 1,
  }).lean();
  if (!client) {
    throw validationError([{ location: 'body', path: 'clientId', message: 'Choose a client' }]);
  }
  if (input.gstin && ![client.gstin, ...(client.otherGstins ?? [])].includes(input.gstin)) {
    throw validationError([
      {
        location: 'body',
        path: 'gstin',
        message: 'Choose one of the client’s GST registrations',
      },
    ]);
  }
  await assertClientLocations(client._id, input.locationIds, 'locationIds');
  // The client's occupancies choose the starting covers. A client recorded without one can still
  // start a proposal; the RFQ asks for it (`missing`).
  const start = await occupancyStart(
    [client.occupancy, ...(client.otherOccupancies ?? [])].flatMap((item) => item?.tacCode ?? []),
    input.locationIds,
  );
  const startMessage = occupancyStartMessage(start);
  const userId = new Types.ObjectId(actor.id);
  const ownerId = input.ownerId ? new Types.ObjectId(input.ownerId) : userId;
  if (input.ownerId) {
    const owner = await UserModel.exists({
      _id: ownerId,
      ...(await usersWithPermission('property.edit')),
    });
    if (!owner) {
      throw validationError([
        {
          location: 'body',
          path: 'ownerId',
          message: 'Choose active staff who can edit proposals',
        },
      ]);
    }
  }
  // A renewal copies last year's policy from the policy software (D-2). Looked up before the
  // transaction: it is a call to another system.
  const renewal = continuesPolicy(input.type);
  const now = new Date();
  const result = renewal
    ? await options.policySource.latest({ gstin: client.gstin, clientName: client.name })
    : null;
  const snapshot = result ? snapshotOf(result, now) : null;
  const created = renewal
    ? snapshot
      ? `Renewal created for ${client.name}; last year’s policy ${snapshot.policyNumber} with ${snapshot.insurer} copied from ${snapshot.source}`
      : `Renewal created for ${client.name}; last year’s policy was not copied: ${result && result.status !== 'FOUND' ? result.message : ''}`
    : `Proposal created for ${client.name}`;
  // The proposal keeps this rate even if GST changes later (M-8).
  const gstRatePercent = await taxRatePercentOn(
    'GST',
    istDay(new Date()),
    options.defaultGstRatePercent,
  );
  return withTransaction(async (session) => {
    const [doc] = await ProposalModel.create(
      [
        {
          reference: await nextReference(session),
          type: input.type,
          stage: 'DRAFT',
          stageOverride: null,
          closedReason: null,
          clientId: client._id,
          ...(input.gstin && input.gstin !== client.gstin ? { gstin: input.gstin } : {}),
          ownerId,
          dueDate: input.dueDate,
          policyStart: input.policyStart,
          policyEnd: input.policyEnd,
          existingPolicy: snapshot,
          existingPolicyLookup: result ? lookupOf(result, now) : null,
          locations: [...new Set(input.locationIds)].map((locationId) => ({
            locationId: new Types.ObjectId(locationId),
            fire: [],
            hypothecation: null,
            openStock: null,
            risk: {},
          })),
          fireOption2: [],
          sections: withStartSections(sectionsFrom(snapshot), start.sections),
          ...(start.fireCovers.length > 0 ? { fireCovers: start.fireCovers } : {}),
          claims: [],
          notes: null,
          gstRatePercent: toDecimal128(gstRatePercent),
          insurers: [],
          activity: [
            { at: now, actorId: userId, message: created },
            ...(startMessage ? [{ at: now, actorId: userId, message: startMessage }] : []),
          ],
          createdBy: userId,
          updatedBy: userId,
        },
      ],
      { session },
    );
    if (!doc) throw new Error('Proposal was not created');
    const record = await recordOf(doc.toObject());
    await writeAudit(
      {
        userId: actor.id,
        action: AUDIT_ACTIONS.PROPOSAL_CREATED,
        entity: AUDIT_ENTITIES.PROPOSAL,
        entityId: record.id,
        before: null,
        after: toProposalAuditView(record),
        requestId: actor.requestId,
      },
      session,
    );
    return record;
  });
}

/** The total of the lines a section's sum insured is made of (SUM_INSURED_LINES); null: none entered. */
function sumOfLines(
  code: OtherSection,
  lines: Partial<Record<string, string | null | undefined>>,
): string | null {
  const values = (SUM_INSURED_LINES[code] ?? []).flatMap((key) => {
    const value = lines[key];
    return value === null || value === undefined ? [] : [value];
  });
  return values.length > 0
    ? values.reduce((total, value) => total.plus(value), new Decimal(0)).toFixed()
    : null;
}

const lineEntries = (values: Partial<Record<string, string | null | undefined>>) =>
  Object.entries(values).flatMap(([key, value]) =>
    value === null || value === undefined ? [] : [{ key, value: toDecimal128(value) }],
  );

/**
 * The Existing column as typed (C-2), or null to follow the policy software's copy: when
 * nothing is typed, or when what is typed is the copy unchanged (the form starts from it).
 */
function existingFiguresOf(input: DataSheetInput, copy: ProposalRecord): ExistingFiguresDoc | null {
  const typed = input.existing;
  const hasExtras = input.fireExtras.some((extra) => extra.existing !== null);
  if (!hasExtras && (!typed || (typed.insurer === null && !hasExistingFigures(input)))) return null;
  const lines = (typed?.fireLines ?? []).filter((line) => line.amount !== null);
  const sections = input.sections.flatMap((section) => {
    const values = lineEntries(section.existingLines);
    return section.existing === null && values.length === 0
      ? []
      : [{ code: section.code, sumInsured: money(section.existing), lines: values }];
  });
  const rupees = (value: string | null | undefined) => (value ? wholeRupees(value) : null);
  const unchanged =
    copy.existing?.source === 'POLICY_SOFTWARE' &&
    typed !== null &&
    !hasExtras &&
    typed.claims === null &&
    typed.changes === null &&
    // A premium left blank is the copy's own.
    [null, rupees(copy.existing.netPremium)].includes(typed.netPremium) &&
    [null, rupees(copy.existing.premiumInclGst)].includes(typed.premiumInclGst) &&
    typed.insurer === copy.existing.insurer &&
    typed.policyNumber === copy.existing.policyNumber &&
    copy.fire.groups.every(
      (line) =>
        rupees(line.existing) ===
        (lines.find((typedLine) => typedLine.group === line.group)?.amount ?? null),
    ) &&
    (lines.length > 0 || rupees(copy.fire.existing) === typed.fireTotal) &&
    copy.sections.every((section) => {
      const entry = input.sections.find((item) => item.code === section.code);
      return (
        rupees(section.existing) === (entry?.existing ?? null) &&
        Object.values(entry?.existingLines ?? {}).every((value) => value === null)
      );
    });
  if (unchanged) return null;
  return {
    insurer: typed?.insurer ?? '',
    policyNumber: typed?.policyNumber ?? null,
    fireLines: lines.map((line) => ({
      group: line.group,
      amount: toDecimal128(line.amount ?? '0'),
    })),
    fireTotal: lines.length > 0 ? null : money(typed?.fireTotal ?? null),
    netPremium: money(typed?.netPremium ?? null),
    premiumInclGst: money(typed?.premiumInclGst ?? null),
    claims: typed?.claims ?? null,
    changes: typed?.changes ?? null,
    sections,
  };
}

/**
 * The product and add-ons as they will be saved (C-1, C-4): a product from the master; one the
 * Fire sum insured does not suggest, with the reason; add-ons from the product's lists.
 */
async function checkProductAndAddons(input: DataSheetInput, preview: ProposalRecord) {
  const issues: { location: 'body'; path: string; message: string }[] = [];
  if (input.product.code !== null) {
    const products = await catalogItems('products');
    const product = products.find((item) => item.code === input.product.code);
    if (!product?.active) {
      issues.push({
        location: 'body',
        path: 'product.code',
        message: 'Choose an active policy from the policy master',
      });
    } else if (preview.product?.source === 'OVERRIDE' && !input.product.reason) {
      issues.push({
        location: 'body',
        path: 'product.reason',
        message: `Say why ${product.name} is chosen: a Fire sum insured of ${formatRupeesShort(wholeRupees(preview.fire.proposed1))} suggests ${preview.suggestedProducts.map((item) => item.code).join(' or ')}`,
      });
    }
  }
  if (input.addons.length > 0) {
    const master = await catalogItems('addons');
    const lists = new Set(preview.addonLists);
    const listed = new Set(
      master
        .filter((addon) => addon.active)
        .map((addon) => `${addon.list}|${addon.name.toLowerCase()}`),
    );
    const product = preview.product?.code ?? 'no policy';
    for (const [index, addon] of input.addons.entries()) {
      if (!lists.has(addon.list)) {
        issues.push({
          location: 'body',
          path: `addons.${index}`,
          message: `${addon.name} is on the ${ADDON_LIST_LABELS[addon.list]} list, which ${product} does not use`,
        });
      } else if (!listed.has(`${addon.list}|${addon.name.toLowerCase()}`)) {
        issues.push({
          location: 'body',
          path: `addons.${index}`,
          message: `${addon.name} is not an active add-on of the ${ADDON_LIST_LABELS[addon.list]} list`,
        });
      }
    }
  }
  if (issues.length > 0) throw validationError(issues);
}

/**
 * Reads the client's Data Sheet workbook for a case (DS-08): the values to fill its Data Sheet
 * form, with warnings. Nothing is saved; a locked or closed case refuses it.
 */
export async function readExistingFromFile(
  id: string,
  file: { contentType: string; data: Buffer },
  reader: ExistingOcrReader,
): Promise<ExistingOcr> {
  const doc = await loadDoc(id);
  // Existing figures are a renewal's only (hard rule, client 16 Nov 2026).
  if (!continuesPolicy(doc.type)) {
    throw validationError([
      { location: 'params', path: 'id', message: 'Existing figures are read for renewals only.' },
    ]);
  }
  assertSheetOpen(doc);
  return reader.read(file);
}

export async function readDataSheetImport(id: string, data: Buffer): Promise<DataSheetImport> {
  const doc = await loadDoc(id);
  assertSheetOpen(doc);
  const result = await readDataSheetWorkbook(data, await recordOf(doc));
  if (!result.ok) {
    throw validationError([{ location: 'body', path: 'file', message: result.message }]);
  }
  return result.value;
}

/** The places a floater covers, read from an uploaded list. Nothing is saved. */
export async function readFloaterImport(id: string, data: Buffer): Promise<FloaterImport> {
  assertSheetOpen(await loadDoc(id));
  return readFloaterLocations(data);
}

/** The case's fields that make its Data Sheet, as an earlier version keeps them. */
const SHEET_FIELDS = [
  'dueDate',
  'policyStart',
  'policyEnd',
  'existingPolicy',
  'existingFigures',
  'locations',
  'fireOption1',
  'fireOption2',
  'fireOption3',
  'fireExtras',
  'fireCovers',
  'product',
  'addons',
  'sections',
  'claims',
  'notes',
  'print',
] as const satisfies readonly (keyof ProposalDoc)[];

/** The case with an earlier version of its Data Sheet, for its download. */
export async function proposalAtVersion(id: string, version?: number): Promise<ProposalRecord> {
  const doc = await loadDoc(id);
  const current = doc.dataSheetVersion ?? 1;
  if (version === undefined || version === current) return recordOf(doc);
  const sheet = await dataSheetVersion('PROPERTY', doc._id, version);
  const fields = new Set<string>(SHEET_FIELDS);
  const rest = Object.fromEntries(Object.entries(doc).filter(([field]) => !fields.has(field)));
  return recordOf({ ...rest, ...sheet, dataSheetVersion: version } as unknown as ProposalDoc);
}

/** The versions of a case's Data Sheet. */
export async function proposalDataSheetVersions(id: string): Promise<DataSheetVersionsResponse> {
  const doc = await loadDoc(id);
  return dataSheetVersions('PROPERTY', doc._id, doc.dataSheetVersion ?? 1);
}

/** What a revised Data Sheet changes: its figures, not only its due date or what it prints. */
function sheetContent(record: ProposalRecord): string {
  return rfqFingerprint({ ...record, dueDate: '', print: DEFAULT_PRINT_OPTIONS }, NO_RFQ_EDITS);
}

/**
 * Replaces the Data Sheet. Once the RFQ has gone to an insurer, a changed Data Sheet is the next
 * version, and the one it replaces is kept (client review, 28 Dec 2026).
 */
export async function updateDataSheet(
  id: string,
  input: DataSheetInput,
  actor: Actor,
): Promise<ProposalRecord> {
  const doc = await loadDoc(id);
  assertSheetOpen(doc);
  await assertClientLocations(
    doc.clientId,
    input.locations.map((location) => location.locationId),
    'locations',
  );
  const before = await recordOf(doc);
  const extraIds = new Set(input.fireExtras.map((extra) => extra.id));
  const locationIds = new Set(input.locations.map((location) => location.locationId));
  const set: Partial<ProposalDoc> = {
    dueDate: input.dueDate,
    policyStart: input.policyStart,
    policyEnd: input.policyEnd,
    locations: input.locations.map((location) => ({
      locationId: new Types.ObjectId(location.locationId),
      // D1: buildings as a dynamic list; a building with nothing filled in is dropped. Writing
      // this list (never the legacy BUILDING_1/BUILDING_2 keys) migrates old cases on save.
      buildings: location.buildings
        .filter(
          (building) =>
            building.name !== null ||
            building.sqFt !== null ||
            building.ratePerSqFt !== null ||
            building.amount !== null,
        )
        .map((building) => ({
          name: building.name,
          sqFt: money(building.sqFt),
          ratePerSqFt: money(building.ratePerSqFt),
          amount: money(building.amount),
        })),
      fire: location.fire
        .filter((item) => item.sqFt !== null || item.ratePerSqFt !== null || item.amount !== null)
        .map((item) => ({
          key: item.key,
          sqFt: money(item.sqFt),
          ratePerSqFt: money(item.ratePerSqFt),
          amount: money(item.amount),
        })),
      extras: location.extras
        .filter((extra) => extra.amount !== null && extraIds.has(extra.id))
        .map((extra) => ({ id: extra.id, amount: money(extra.amount) })),
      hypothecation: location.hypothecation,
      openStock: location.openStock,
      risk: location.risk,
    })),
    fireExtras: input.fireExtras.map((extra) => ({
      id: extra.id,
      description: extra.description,
      // Existing figures are a renewal's only (hard rule, client 16 Nov 2026).
      existing: continuesPolicy(doc.type) ? money(extra.existing) : null,
      option1: money(extra.option1),
      option2: money(extra.option2),
      option3: money(extra.option3),
    })),
    print: input.print,
    fireOption2: input.fireOption2
      .filter((line) => line.amount !== null)
      .map((line) => ({ group: line.group, amount: money(line.amount) })),
    fireOption3: input.fireOption3
      .filter((line) => line.amount !== null)
      .map((line) => ({ group: line.group, amount: money(line.amount) })),
    fireOption1: input.fireOption1
      .filter((line) => line.amount !== null)
      .map((line) => ({ group: line.group, amount: money(line.amount) })),
    fireCovers: input.fireCovers,
    product: input.product.code ? { code: input.product.code, reason: input.product.reason } : null,
    addons: input.addons,
    sections: input.sections.map((section) => {
      // D-5: an annexure's rows give the section its sum insured; so do the lines it is made of
      // (FLOP's gross profit, Money's safe and single carrying, Fidelity's and PL's limits).
      const rows = isAnnexureSection(section.code) ? section.annexure : [];
      // Then the split by location, or a floater's places: the section's total when they are
      // given and nothing above makes it.
      const byLocation = section.byLocation.flatMap((entry) =>
        entry.amount !== null && locationIds.has(entry.locationId)
          ? [{ locationId: entry.locationId, amount: entry.amount }]
          : [],
      );
      const placed = section.floater.flatMap((place) => place.sumInsured ?? []);
      const totalOf = (amounts: readonly string[]) =>
        amounts.length > 0
          ? amounts.reduce((total, amount) => total.plus(amount), new Decimal(0)).toFixed()
          : null;
      const proposed1 =
        rows.length > 0
          ? totalOf(rows.map((row) => row.sumInsured))
          : (sumOfLines(section.code, section.lines) ??
            totalOf(byLocation.map((entry) => entry.amount)) ??
            totalOf(placed) ??
            section.proposed1);
      // Several lines (Money) add up in Option 2 too; a single line's Option 2 is the section's.
      const proposed2 =
        (SUM_INSURED_LINES[section.code]?.length ?? 0) > 1
          ? (sumOfLines(section.code, section.lines2) ?? section.proposed2)
          : section.proposed2;
      return {
        code: section.code,
        included: section.included,
        proposed1: money(proposed1),
        proposed2: money(proposed2),
        lines: lineEntries(section.lines),
        lines2: lineEntries(section.lines2),
        basis: hasBasis(section.code) ? section.basis : null,
        basis2: hasBasis(section.code) ? section.basis2 : null,
        existingBasis:
          hasBasis(section.code) && continuesPolicy(doc.type) ? section.existingBasis : null,
        byLocation: byLocation.map((entry) => ({
          locationId: new Types.ObjectId(entry.locationId),
          amount: toDecimal128(entry.amount),
        })),
        floater: section.floater.map((place) => ({
          address: place.address,
          pincode: place.pincode,
          sumInsured: money(place.sumInsured),
        })),
        covers: section.covers,
        annexure: rows.map((row) => ({
          description: row.description,
          quantity: row.quantity === null ? null : Number(row.quantity),
          dimensions: row.dimensions,
          makeModel: row.makeModel,
          serialNo: row.serialNo,
          year: row.year,
          sumInsured: toDecimal128(row.sumInsured),
        })),
      };
    }),
    claims: input.claims.map((claim) => ({
      period: claim.period,
      policyType: claim.policyType,
      sumInsured: money(claim.sumInsured),
      premium: money(claim.premium),
      claimedAmount: money(claim.claimedAmount),
      remarks: claim.remarks,
      insurer: claim.insurer,
    })),
    notes: input.notes,
  };
  // The Existing column: the policy in force, typed or copied. Renewals only (hard rule, client
  // 16 Nov 2026): new business keeps no existing figures, whatever is sent.
  const copy = await recordOf({ ...doc, ...set, existingFigures: null });
  set.existingFigures = continuesPolicy(doc.type) ? existingFiguresOf(input, copy) : null;
  const next = await recordOf({ ...doc, ...set });
  await checkProductAndAddons(input, next);
  const current = doc.dataSheetVersion ?? 1;
  const revised = before.issued && sheetContent(next) !== sheetContent(before);
  if (!revised) {
    return saveWith(doc, set, 'Data Sheet saved', AUDIT_ACTIONS.PROPOSAL_UPDATED, actor, before);
  }
  return saveWith(
    doc,
    { ...set, dataSheetVersion: current + 1 },
    `Data Sheet revised: version ${current + 1}`,
    AUDIT_ACTIONS.PROPOSAL_UPDATED,
    actor,
    before,
    {
      // Two people revising at once cannot both make the next version.
      guard: { dataSheetVersion: doc.dataSheetVersion ?? null },
      changed: () =>
        conflict(
          ERROR_CODES.CONFLICT,
          'Someone else revised this Data Sheet while you were working. Reload the case and try again.',
        ),
      also: (session) =>
        keepDataSheetVersion(
          {
            line: 'PROPERTY',
            caseId: doc._id,
            version: current,
            sheet: sheetFieldsOf(doc, SHEET_FIELDS),
            replacedBy: new Types.ObjectId(actor.id),
          },
          session,
        ),
    },
  );
}

/** Chooses the insurers (up to five). Insurers the RFQ was sent to stay on the list. */
export async function setInsurers(
  id: string,
  input: SetProposalInsurersRequest,
  actor: Actor,
): Promise<ProposalRecord> {
  const doc = await loadDoc(id);
  const wanted = new Set(input.insurerIds);
  const sentMissing = doc.insurers.filter(
    (insurer) => hasRfq(insurer.status) && !wanted.has(insurer.insurerId.toHexString()),
  );
  if (sentMissing.length > 0) {
    throw conflict(ERROR_CODES.CONFLICT, 'An insurer the RFQ was sent to cannot be taken off.');
  }
  const current = new Map(
    doc.insurers.map((insurer) => [insurer.insurerId.toHexString(), insurer]),
  );
  const added = input.insurerIds.filter((insurerId) => !current.has(insurerId));
  const found = await InsurerModel.find(
    { _id: { $in: added.map((insurerId) => new Types.ObjectId(insurerId)) } },
    { company: 1, branch: 1, active: 1 },
  ).lean();
  if (found.length !== added.length || found.some((insurer) => !insurer.active)) {
    throw validationError([
      {
        location: 'body',
        path: 'insurerIds',
        message: 'Choose active insurers from the insurer master',
      },
    ]);
  }
  const before = await recordOf(doc);
  return saveWith(
    doc,
    {
      insurers: input.insurerIds.map(
        (insurerId) =>
          current.get(insurerId) ?? {
            insurerId: new Types.ObjectId(insurerId),
            status: 'NOT_SENT' as const,
            sentAt: null,
            sentBy: null,
          },
      ),
    },
    added.length > 0
      ? `Insurers added: ${found.map((insurer) => `${insurer.company}, ${insurer.branch}`).join('; ')}`
      : 'Insurers changed',
    AUDIT_ACTIONS.PROPOSAL_UPDATED,
    actor,
    before,
  );
}

/**
 * An insurer's status once the RFQ goes to it: Sent, except where it already answered on this
 * version of the Data Sheet (its quote was recorded before the RFQ was mailed).
 */
export function statusOnceSent(
  insurer: { status: InsurerStatus; sentAt: Date | string | null; dataSheetVersion?: number },
  version: number,
): InsurerStatus {
  const answered = hasRfq(insurer.status) && !isAwaitingResponse(insurer.status);
  return answered && (insurer.dataSheetVersion ?? 1) >= version ? insurer.status : 'SENT';
}

/** Records that the RFQ was emailed to these insurers. The Data Sheet must be complete. */
export async function markRfqSent(
  id: string,
  input: MarkRfqSentRequest,
  actor: Actor,
): Promise<ProposalRecord> {
  const doc = await loadDoc(id);
  const before = await recordOf(doc);
  if (before.missing.length > 0) {
    throw conflict(
      ERROR_CODES.DATA_SHEET_INCOMPLETE,
      'Finish the Data Sheet before sending the RFQ.',
      {
        missing: before.missing,
      },
    );
  }
  // R-5: an RFQ goes to insurers, by mail or by hand, only once approved.
  await approvedRfq(before);
  const chosen = new Set(input.insurerIds);
  const unknown = input.insurerIds.filter(
    (insurerId) => !doc.insurers.some((insurer) => insurer.insurerId.toHexString() === insurerId),
  );
  if (unknown.length > 0) {
    throw validationError([
      { location: 'body', path: 'insurerIds', message: 'Choose insurers already on the proposal' },
    ]);
  }
  const now = new Date();
  const dueDate = input.dueDate ?? doc.dueDate;
  const sentTo = before.insurers.filter(
    (insurer) => chosen.has(insurer.insurerId) && insurer.rfqDue,
  );
  const due = new Set(sentTo.map((insurer) => insurer.insurerId));
  const version = before.dataSheetVersion;
  return saveWith(
    doc,
    {
      insurers: doc.insurers.map((insurer) =>
        due.has(insurer.insurerId.toHexString())
          ? {
              ...insurer,
              status: statusOnceSent(insurer, version),
              dataSheetVersion: version,
              sentVia: 'OUTSIDE' as const,
              sentAt: now,
              sentBy: new Types.ObjectId(actor.id),
              dueDate,
            }
          : insurer,
      ),
    },
    sentTo.length > 0
      ? `RFQ sent outside the app to ${sentTo.map((insurer) => `${insurer.company}, ${insurer.branch} (${insurer.rfqEmails.join(', ')})`).join('; ')}, quotes due ${formatDate(dueDate)}`
      : null,
    AUDIT_ACTIONS.RFQ_SENT,
    actor,
    before,
  );
}

/** The proposal for an RFQ download, audited as an export. The Data Sheet must be complete. */
export async function proposalForRfq(
  id: string,
  actor: Actor,
  format: 'xlsx' | 'pdf' = 'xlsx',
): Promise<ProposalRecord> {
  const record = await getProposal(id);
  if (record.missing.length > 0) {
    throw conflict(ERROR_CODES.DATA_SHEET_INCOMPLETE, 'Finish the Data Sheet before the RFQ.', {
      missing: record.missing,
    });
  }
  await writeAudit({
    userId: actor.id,
    action: AUDIT_ACTIONS.RFQ_DOWNLOADED,
    entity: AUDIT_ENTITIES.PROPOSAL,
    entityId: record.id,
    after: { reference: record.reference, fireProposed1: record.fire.proposed1, format },
    requestId: actor.requestId,
  });
  return record;
}

/**
 * Fetches last year's policy again for a renewal (for example after the policy software was
 * down). The Existing column is replaced; sections are filled from it only if none were yet.
 */
export async function refreshExistingPolicy(
  id: string,
  actor: Actor,
  source: ExistingPolicySource,
): Promise<ProposalRecord> {
  const doc = await loadDoc(id);
  if (!continuesPolicy(doc.type)) {
    throw conflict(ERROR_CODES.CONFLICT, 'Only a renewal has an existing policy.');
  }
  assertSheetOpen(doc);
  const client = await ClientModel.findById(doc.clientId, { name: 1, gstin: 1 }).lean();
  if (!client) throw notFound('The proposal’s client no longer exists');
  const result = await source.latest({ gstin: client.gstin, clientName: client.name });
  const now = new Date();
  const snapshot = snapshotOf(result, now);
  const before = await recordOf(doc);
  return saveWith(
    doc,
    {
      existingPolicy: snapshot ?? doc.existingPolicy ?? null,
      existingPolicyLookup: lookupOf(result, now),
      // The copy just fetched replaces what was typed in the Existing column.
      ...(snapshot ? { existingFigures: null } : {}),
      ...(snapshot && doc.sections.length === 0 ? { sections: sectionsFrom(snapshot) } : {}),
    },
    snapshot
      ? `Last year’s policy ${snapshot.policyNumber} with ${snapshot.insurer} copied from ${snapshot.source}`
      : `Last year’s policy was not copied: ${result.status === 'FOUND' ? '' : result.message}`,
    AUDIT_ACTIONS.PROPOSAL_UPDATED,
    actor,
    before,
  );
}

/**
 * Moves a case to its next stage (Quotes Received onwards, one at a time), or closes it with the
 * reason. Draft, Data Sheet and RFQ Sent follow from the work itself.
 */
export async function moveStage(
  id: string,
  input: MoveProposalStageRequest,
  actor: Actor,
): Promise<ProposalRecord> {
  const doc = await loadDoc(id);
  const before = await recordOf(doc);
  if (input.stage === 'CLOSED') {
    if (before.stage === 'PLACED' || before.stage === 'CLOSED') {
      throw conflict(
        ERROR_CODES.CONFLICT,
        `A case that is ${PROPOSAL_STAGE_LABELS[before.stage]} cannot be closed.`,
      );
    }
  } else if (input.stage !== before.nextStage) {
    throw conflict(
      ERROR_CODES.CONFLICT,
      before.nextStage
        ? `The next stage is ${PROPOSAL_STAGE_LABELS[before.nextStage]}.`
        : `The stage follows the Data Sheet and the RFQ until the RFQ is sent.`,
    );
  }
  // Every stage after RFQ Sent follows the work recorded on its tab.
  if (input.stage === 'QUOTES_RECEIVED' && !(await QuoteModel.exists({ proposalId: doc._id }))) {
    throw conflict(
      ERROR_CODES.CONFLICT,
      'Record an insurer’s quote on the Quotes tab; that moves the case to Quotes Received.',
    );
  }
  if (
    input.stage === 'QCR' &&
    !(await QcrModel.exists({ proposalId: doc._id, approval: { $ne: null } }))
  ) {
    throw conflict(
      ERROR_CODES.CONFLICT,
      'Get the QCR approved on the QCR tab; that moves the case to QCR.',
    );
  }
  if (
    input.stage === 'CLIENT_APPROVAL' &&
    !(await ClientApprovalModel.exists({ proposalId: doc._id }))
  ) {
    throw conflict(
      ERROR_CODES.CONFLICT,
      'Record the quote the client accepted on the Client approval tab; that moves the case to Client Approval.',
    );
  }
  if (input.stage === 'PLACEMENT_SLIP' || input.stage === 'PLACED') {
    const slip = await PlacementSlipModel.findOne(
      { proposalId: doc._id },
      { sends: 1, placed: 1 },
    ).lean();
    if (input.stage === 'PLACEMENT_SLIP' && !slip?.sends.some((send) => send.result !== 'FAILED')) {
      throw conflict(
        ERROR_CODES.CONFLICT,
        'Send the approved placement slip to the insurer on the Placement slip tab; that moves the case to Placement Slip.',
      );
    }
    if (input.stage === 'PLACED' && !slip?.placed) {
      throw conflict(
        ERROR_CODES.CONFLICT,
        'Record the policy or cover note on the Placement slip tab; that moves the case to Placed.',
      );
    }
  }
  return saveWith(
    doc,
    {
      stageOverride: input.stage,
      closedReason: input.stage === 'CLOSED' ? input.reason : null,
    },
    input.stage === 'CLOSED'
      ? `Case closed: ${input.reason ?? ''}`
      : `Moved to ${PROPOSAL_STAGE_LABELS[input.stage]}${input.reason ? `: ${input.reason}` : ''}`,
    AUDIT_ACTIONS.PROPOSAL_STAGE_CHANGED,
    actor,
    before,
  );
}
