import {
  ADDON_LISTS,
  BURGLARY_BASES,
  EXISTING_POLICY_STATUSES,
  FIRE_GROUPS,
  FIRE_ITEM_KEYS,
  INSURER_STATUSES,
  MAIL_RESULTS,
  OTHER_SECTIONS,
  PROPOSAL_STAGES,
  PROPOSAL_TYPES,
  RESPONSE_STATUSES,
  type AddonList,
  type BurglaryBasis,
  type EmailTemplateKind,
  type InsurerStatus,
  type MailResult,
  type ProposalType,
  type ResponseStatus,
  type FireGroup,
  type FireItemKey,
  type OtherSection,
  type PrintOptions,
  type ProposalStage,
} from '../../shared/index.ts';
import { Schema, model, type Types } from 'mongoose';
import { printOptionsSchema } from '../data-sheet-versions/data-sheet-versions.ts';

type Money = Types.Decimal128 | null;

export interface FireItemDoc {
  key: FireItemKey;
  sqFt: Money;
  ratePerSqFt: Money;
  /** As typed; null on a measured item means area × rate. */
  amount: Money;
}

/** D1: a building on a location, part of the Fire BUILDING line. */
export interface BuildingDoc {
  name: string | null;
  sqFt: Money;
  ratePerSqFt: Money;
  /** As typed; null means area × rate. */
  amount: Money;
}

export interface ProposalLocationDoc {
  locationId: Types.ObjectId;
  /** D1: the location's buildings (any number); missing on proposals saved before D1. */
  buildings?: BuildingDoc[];
  fire: FireItemDoc[];
  /** The sum insured here of the Fire items added on the case (fireExtras), by id. */
  extras?: Array<{ id: string; amount: Money }>;
  hypothecation: string | null;
  openStock: string | null;
  /** Missing when empty (Mongoose drops empty objects in nested documents). */
  risk?: Record<string, string | null>;
}

/**
 * One insurer on a case. Proposals saved before RFQ email hold only insurerId, status (Not sent
 * or Sent), sentAt and sentBy; the other fields read as null or 0 when missing.
 */
export interface ProposalInsurerDoc {
  insurerId: Types.ObjectId;
  status: InsurerStatus;
  sentVia?: 'APP' | 'OUTSIDE' | null;
  sentAt: Date | null;
  sentBy: Types.ObjectId | null;
  /** The quote due date given to this insurer (YYYY-MM-DD). */
  dueDate?: string | null;
  /** The Data Sheet version it was sent, or answered on; missing: 1. */
  dataSheetVersion?: number;
  reminderCount?: number;
  lastRemindedAt?: Date | null;
  response?: {
    status: ResponseStatus;
    note: string | null;
    at: Date;
    by: Types.ObjectId;
  } | null;
  /** The last mail sent or tried for this insurer (the full mail is in mail_log). */
  lastMail?: {
    id: Types.ObjectId;
    /** An insurer only ever gets these two; the QCR goes to the insured. */
    kind: Extract<EmailTemplateKind, 'RFQ' | 'REMINDER'>;
    at: Date;
    result: MailResult;
  } | null;
  /** Set while a mail to this insurer is being sent, so two sends cannot both mail it. */
  sending?: { sendId: string; at: Date } | null;
}

export interface AnnexureRowDoc {
  description: string;
  quantity: number | null;
  dimensions: string | null;
  makeModel: string | null;
  serialNo: string | null;
  year: string | null;
  sumInsured: Types.Decimal128;
}

/** Last year's policy as copied onto a renewal (the Existing column). */
export interface ExistingPolicyDoc {
  source: string;
  fetchedAt: Date;
  insurer: string;
  policyNumber: string;
  product: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  sections: Array<{ code: string; sumInsured: Types.Decimal128; premium: Money }>;
  fireLines: Array<{ group: FireGroup; sumInsured: Types.Decimal128 }>;
  totalSumInsured: Types.Decimal128;
  netPremium: Money;
  gst: Money;
  totalPremium: Money;
}

/** Renewals: the Existing column as typed on the Data Sheet (C-2), used instead of the copy. */
export interface ExistingFiguresDoc {
  insurer: string;
  policyNumber: string | null;
  fireLines: Array<{ group: FireGroup; amount: Types.Decimal128 }>;
  /** The Fire total when no line is given. */
  fireTotal: Money;
  sections: Array<{
    code: OtherSection;
    sumInsured: Money;
    lines: Array<{ key: string; value: Types.Decimal128 }>;
  }>;
  /** The expiring policy's premium, claims and changes; missing on older proposals. */
  netPremium?: Money;
  premiumInclGst?: Money;
  claims?: string | null;
  changes?: string | null;
}

/** A Fire item added after item 7, with its own description (28 Dec 2026). */
export interface FireExtraDoc {
  id: string;
  description: string;
  existing: Money;
  option1: Money;
  option2: Money;
  option3: Money;
}

export interface CoverDoc {
  name: string;
  required: boolean;
}

export interface ProposalDoc {
  _id: Types.ObjectId;
  reference: string;
  type: ProposalType;
  /** The current stage, kept for filtering: the override when set, else derived from the work. */
  stage: ProposalStage;
  /** A stage set by the team (Quotes Received onwards, or Closed). */
  stageOverride?: ProposalStage | null;
  closedReason?: string | null;
  /** Moved to the Deleted bin (kept, hidden everywhere until restored); null when live. */
  deleted?: { at: Date; by: Types.ObjectId } | null;
  clientId: Types.ObjectId;
  /** The client's GST registration the policy is for, when not its main one. */
  gstin?: string | null;
  ownerId: Types.ObjectId;
  /** Dates as YYYY-MM-DD (India time), never shifted by time zones. */
  dueDate: string;
  policyStart: string | null;
  policyEnd?: string | null;
  existingPolicy?: ExistingPolicyDoc | null;
  existingPolicyLookup?: {
    status: (typeof EXISTING_POLICY_STATUSES)[number];
    message: string | null;
    checkedAt: Date;
  } | null;
  /** Missing until the Data Sheet types the Existing column. */
  existingFigures?: ExistingFiguresDoc | null;
  /** The product chosen (C-1); missing or null follows the suggestion. */
  product?: { code: string; reason: string | null } | null;
  /** Add-on covers chosen from the product's lists (C-4). */
  addons?: Array<{ list: AddonList; name: string }>;
  /** Fire's add-on covers asked for (C-6). */
  fireCovers?: CoverDoc[];
  locations: ProposalLocationDoc[];
  fireOption2: Array<{ group: FireGroup; amount: Money }>;
  /** Fire Option 3 by line; missing on proposals saved before it existed. */
  fireOption3?: Array<{ group: FireGroup; amount: Money }>;
  /**
   * Fire Option 1 override per line (renewal and roll-on only): when set, these replace the
   * location-calculated totals for the Proposed – Option 1 column. Missing on new business and on
   * renewals saved before this field existed (falls back to the location sum).
   */
  fireOption1?: Array<{ group: FireGroup; amount: Money }>;
  /** Fire items added on the case; missing when there are none. */
  fireExtras?: FireExtraDoc[];
  /** What the case prints; missing on older proposals (DEFAULT_PRINT_OPTIONS). */
  print?: PrintOptions;
  /** The Data Sheet's version; missing means 1. Earlier versions are in data_sheet_versions. */
  dataSheetVersion?: number;
  sections: Array<{
    code: OtherSection;
    included: boolean;
    proposed1: Money;
    proposed2: Money;
    /** The section's Data Sheet lines (SECTION_LINES); missing on older proposals. */
    lines?: Array<{ key: string; value: Types.Decimal128 }>;
    /** Option 2 of the lines (C-2). */
    lines2?: Array<{ key: string; value: Types.Decimal128 }>;
    /** Burglary and Burglary Floater: the basis (C-3). */
    basis?: BurglaryBasis | null;
    basis2?: BurglaryBasis | null;
    existingBasis?: BurglaryBasis | null;
    /** The sum insured split by risk location. */
    byLocation?: Array<{ locationId: Types.ObjectId; amount: Types.Decimal128 }>;
    /** The places a floater covers. */
    floater?: Array<{ address: string; pincode: string | null; sumInsured: Money }>;
    /** The section's add-on covers asked for (C-6). */
    covers?: CoverDoc[];
    /** The annexure grid (ANNEXURE_SECTIONS); missing on older proposals. */
    annexure?: AnnexureRowDoc[];
  }>;
  claims: Array<{
    period: string;
    policyType: string | null;
    sumInsured: Money;
    premium: Money;
    claimedAmount: Money;
    remarks: string | null;
    insurer: string | null;
  }>;
  notes: string | null;
  /** GST % in force when the proposal was created (tax master), kept for its documents. */
  gstRatePercent?: Types.Decimal128 | null;
  insurers: ProposalInsurerDoc[];
  activity: Array<{
    at: Date;
    actorId: Types.ObjectId | null;
    actorRoles?: string[];
    message: string;
  }>;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const money = { type: Schema.Types.Decimal128, default: null };
const text = { type: String, default: null };
// Nested parts drop unknown fields rather than throw: Mongoose's transaction wrapper sets an internal
// `__v` on nested documents when it resets them. Requests are validated strictly before this anyway.
const noId = { _id: false, versionKey: false as const, strict: true as const };

const lineSchema = () =>
  new Schema(
    {
      key: { type: String, required: true },
      value: { type: Schema.Types.Decimal128, required: true },
    },
    noId,
  );
const coverSchema = () =>
  new Schema(
    { name: { type: String, required: true }, required: { type: Boolean, required: true } },
    noId,
  );

const proposalSchema = new Schema<ProposalDoc>(
  {
    reference: { type: String, required: true },
    type: { type: String, enum: PROPOSAL_TYPES, required: true, default: 'NEW' },
    stage: { type: String, enum: PROPOSAL_STAGES, required: true },
    stageOverride: { type: String, enum: [...PROPOSAL_STAGES, null], default: null },
    closedReason: text,
    deleted: {
      type: new Schema(
        {
          at: { type: Date, required: true },
          by: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        },
        noId,
      ),
      default: null,
    },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true },
    gstin: { type: String, default: undefined },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    dueDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    policyStart: { type: String, default: null },
    policyEnd: { type: String, default: null },
    existingPolicy: {
      type: new Schema(
        {
          source: { type: String, required: true },
          fetchedAt: { type: Date, required: true },
          insurer: { type: String, required: true },
          policyNumber: { type: String, required: true },
          product: text,
          periodStart: text,
          periodEnd: text,
          sections: [
            new Schema(
              {
                code: { type: String, required: true },
                sumInsured: { type: Schema.Types.Decimal128, required: true },
                premium: money,
              },
              noId,
            ),
          ],
          fireLines: [
            new Schema(
              {
                group: { type: String, enum: FIRE_GROUPS, required: true },
                sumInsured: { type: Schema.Types.Decimal128, required: true },
              },
              noId,
            ),
          ],
          totalSumInsured: { type: Schema.Types.Decimal128, required: true },
          netPremium: money,
          gst: money,
          totalPremium: money,
        },
        noId,
      ),
      default: null,
    },
    existingPolicyLookup: {
      type: new Schema(
        {
          status: { type: String, enum: EXISTING_POLICY_STATUSES, required: true },
          message: text,
          checkedAt: { type: Date, required: true },
        },
        noId,
      ),
      default: null,
    },
    existingFigures: {
      type: new Schema(
        {
          insurer: { type: String, required: true },
          policyNumber: text,
          fireLines: [
            new Schema(
              {
                group: { type: String, enum: FIRE_GROUPS, required: true },
                amount: { type: Schema.Types.Decimal128, required: true },
              },
              noId,
            ),
          ],
          fireTotal: money,
          netPremium: money,
          premiumInclGst: money,
          claims: text,
          changes: text,
          sections: [
            new Schema(
              {
                code: { type: String, enum: OTHER_SECTIONS, required: true },
                sumInsured: money,
                lines: [lineSchema()],
              },
              noId,
            ),
          ],
        },
        noId,
      ),
      default: undefined,
    },
    product: {
      type: new Schema({ code: { type: String, required: true }, reason: text }, noId),
      default: undefined,
    },
    addons: {
      type: [
        new Schema(
          {
            list: { type: String, enum: ADDON_LISTS, required: true },
            name: { type: String, required: true },
          },
          noId,
        ),
      ],
      default: undefined,
    },
    fireCovers: { type: [coverSchema()], default: undefined },
    locations: [
      new Schema(
        {
          locationId: { type: Schema.Types.ObjectId, ref: 'ClientLocation', required: true },
          // D1: buildings as a dynamic list. Missing on proposals saved before D1 and on legacy
          // cases whose buildings are still the old BUILDING_1/BUILDING_2 fire items (the mapper
          // reads those into buildings; they are rewritten here on the next Data Sheet save).
          buildings: {
            type: [
              new Schema({ name: text, sqFt: money, ratePerSqFt: money, amount: money }, noId),
            ],
            default: undefined,
          },
          fire: [
            new Schema(
              {
                // Legacy BUILDING_1/BUILDING_2 keys are read tolerantly (lean reads in the mapper)
                // and are never written back: updateDataSheet sends only current FIRE_ITEM_KEYS.
                key: { type: String, enum: FIRE_ITEM_KEYS, required: true },
                sqFt: money,
                ratePerSqFt: money,
                amount: money,
              },
              noId,
            ),
          ],
          extras: {
            type: [new Schema({ id: { type: String, required: true }, amount: money }, noId)],
            default: undefined,
          },
          hypothecation: text,
          openStock: text,
          risk: { type: Schema.Types.Mixed, default: {} },
        },
        noId,
      ),
    ],
    fireOption2: [
      new Schema(
        { group: { type: String, enum: FIRE_GROUPS, required: true }, amount: money },
        noId,
      ),
    ],
    fireOption3: {
      type: [
        new Schema(
          { group: { type: String, enum: FIRE_GROUPS, required: true }, amount: money },
          noId,
        ),
      ],
      default: undefined,
    },
    fireOption1: {
      type: [
        new Schema(
          { group: { type: String, enum: FIRE_GROUPS, required: true }, amount: money },
          noId,
        ),
      ],
      default: undefined,
    },
    fireExtras: {
      type: [
        new Schema(
          {
            id: { type: String, required: true },
            description: { type: String, required: true },
            existing: money,
            option1: money,
            option2: money,
            option3: money,
          },
          noId,
        ),
      ],
      default: undefined,
    },
    print: {
      type: printOptionsSchema,
      default: undefined,
    },
    dataSheetVersion: { type: Number, default: undefined, min: 1 },
    sections: [
      new Schema(
        {
          code: { type: String, enum: OTHER_SECTIONS, required: true },
          included: { type: Boolean, required: true },
          proposed1: money,
          proposed2: money,
          lines: [lineSchema()],
          lines2: { type: [lineSchema()], default: undefined },
          basis: { type: String, enum: [...BURGLARY_BASES, null], default: undefined },
          basis2: { type: String, enum: [...BURGLARY_BASES, null], default: undefined },
          existingBasis: { type: String, enum: [...BURGLARY_BASES, null], default: undefined },
          byLocation: {
            type: [
              new Schema(
                {
                  locationId: { type: Schema.Types.ObjectId, required: true },
                  amount: { type: Schema.Types.Decimal128, required: true },
                },
                noId,
              ),
            ],
            default: undefined,
          },
          floater: {
            type: [
              new Schema(
                { address: { type: String, required: true }, pincode: text, sumInsured: money },
                noId,
              ),
            ],
            default: undefined,
          },
          covers: { type: [coverSchema()], default: undefined },
          annexure: [
            new Schema(
              {
                description: { type: String, required: true },
                quantity: { type: Number, default: null },
                dimensions: text,
                makeModel: text,
                serialNo: text,
                year: text,
                sumInsured: { type: Schema.Types.Decimal128, required: true },
              },
              noId,
            ),
          ],
        },
        noId,
      ),
    ],
    claims: [
      new Schema(
        {
          period: { type: String, required: true },
          policyType: text,
          sumInsured: money,
          premium: money,
          claimedAmount: money,
          remarks: text,
          insurer: text,
        },
        noId,
      ),
    ],
    notes: text,
    gstRatePercent: money,
    insurers: [
      new Schema(
        {
          insurerId: { type: Schema.Types.ObjectId, ref: 'Insurer', required: true },
          status: { type: String, enum: INSURER_STATUSES, required: true },
          sentVia: { type: String, enum: ['APP', 'OUTSIDE', null], default: null },
          sentAt: { type: Date, default: null },
          sentBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
          dueDate: { type: String, default: null },
          dataSheetVersion: { type: Number, default: undefined, min: 1 },
          reminderCount: { type: Number, default: 0, min: 0 },
          lastRemindedAt: { type: Date, default: null },
          response: {
            type: new Schema(
              {
                status: { type: String, enum: RESPONSE_STATUSES, required: true },
                note: { type: String, default: null },
                at: { type: Date, required: true },
                by: { type: Schema.Types.ObjectId, ref: 'User', required: true },
              },
              noId,
            ),
            default: null,
          },
          lastMail: {
            type: new Schema(
              {
                id: { type: Schema.Types.ObjectId, ref: 'MailLog', required: true },
                kind: { type: String, enum: ['RFQ', 'REMINDER'], required: true },
                at: { type: Date, required: true },
                result: { type: String, enum: MAIL_RESULTS, required: true },
              },
              noId,
            ),
            default: null,
          },
          sending: {
            type: new Schema(
              { sendId: { type: String, required: true }, at: { type: Date, required: true } },
              noId,
            ),
            default: null,
          },
        },
        noId,
      ),
    ],
    activity: [
      new Schema(
        {
          at: { type: Date, required: true },
          actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
          // A1: the actor's role codes at the time, snapshotted; undefined on older entries.
          actorRoles: { type: [String], default: undefined },
          message: { type: String, required: true },
        },
        noId,
      ),
    ],
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { collection: 'proposals', timestamps: true, strict: 'throw', minimize: false },
);

proposalSchema.index({ reference: 1 }, { unique: true });
proposalSchema.index({ clientId: 1, _id: -1 });
proposalSchema.index({ stage: 1, _id: -1 });
proposalSchema.index({ type: 1, _id: -1 });
// A4: the renewal-due scan reads placed cases by policy end date (not every scan touches all cases).
proposalSchema.index({ stage: 1, policyEnd: 1 });

// Cases in the Deleted bin are left out of every query (lists, worklists, the case and all its
// work) unless the query names `deleted` itself, as the bin and the audit log do.
proposalSchema.pre(
  ['find', 'findOne', 'findOneAndUpdate', 'updateOne', 'updateMany', 'countDocuments', 'distinct'],
  function () {
    if (!('deleted' in this.getFilter())) void this.where({ deleted: null });
  },
);
proposalSchema.pre('aggregate', function () {
  const first = this.pipeline()[0] as { $match?: Record<string, unknown> } | undefined;
  if (!first?.$match || !('deleted' in first.$match)) {
    this.pipeline().unshift({ $match: { deleted: null } });
  }
});

export const ProposalModel = model<ProposalDoc>('Proposal', proposalSchema);

/** Sequence numbers, one document per series (for example "proposal-2026"). */
interface CounterDoc {
  _id: string;
  seq: number;
}

const counterSchema = new Schema<CounterDoc>(
  { _id: { type: String, required: true }, seq: { type: Number, required: true } },
  { collection: 'counters', versionKey: false },
);

export const CounterModel = model<CounterDoc>('Counter', counterSchema);
