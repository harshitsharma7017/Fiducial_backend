import {
  SPECIALTY_PRODUCTS,
  SPECIALTY_TYPES,
  type PrintOptions,
  type SpecialtyProduct,
  type SpecialtyType,
} from '../../shared/index.ts';
import { Schema, model, type Types } from 'mongoose';
import { printOptionsSchema } from '../data-sheet-versions/data-sheet-versions.ts';

// An Engineering, Marine or Miscellaneous case (CAR / EAR, CPM, Marine open / STOP / specific
// voyage, Custom Duty, House Holder, Jeweller's Block, Event, Golfer's Indemnity): the client's
// schedule for the product, the insurers the RFQ went to, their quotes and the placement.

export interface SpecialtyItemDoc {
  id: string;
  group: string | null;
  label: string;
  detail: string | null;
  existing: string | null;
  proposed: string | null;
  inTotal: boolean;
}

export interface SpecialtyLineDoc {
  id: string;
  group: string | null;
  label: string;
  existing: string | null;
  proposed: string | null;
}

export interface SpecialtyConditionDoc {
  id: string;
  group: string | null;
  label: string;
  detail: string | null;
  /** Missing on cases older than the QCR's Existing and Proposed ticks: both ticked. */
  existing?: boolean;
  proposed?: boolean;
}

export interface SpecialtyTableDoc {
  id: string;
  title: string;
  columns: string[];
  rows: string[][];
  valueColumn: number | null;
  itemId: string | null;
}

export interface SpecialtyExistingDoc {
  policyNumber: string | null;
  insurer: string | null;
  sumInsured: string | null;
  premium: string | null;
  policyPeriod: string | null;
  projectCompletion: string | null;
  policyExtension: string | null;
  claims: string | null;
  changes: string | null;
}

export interface SpecialtyPremiumDoc {
  optionId: string;
  rate: string | null;
  netPremium: string | null;
  stampDuty: string | null;
  installments: string[];
}

export interface SpecialtyQuoteDoc {
  insurerId: Types.ObjectId;
  paymentInFavourOf: string | null;
  premiums: SpecialtyPremiumDoc[];
  responses: Map<string, string> | Record<string, string>;
  accepted: string[];
  extraConditions: string[];
}

export interface SpecialtyRfqInsurerDoc {
  insurerId: Types.ObjectId;
  sentOn: string | null;
}

export interface SpecialtyPlacementDoc {
  insurerId: Types.ObjectId;
  optionId: string;
  policyNumber: string | null;
  policyStart: string | null;
  policyEnd: string | null;
  updatedAt: Date;
}

export interface SpecialtyCaseDoc {
  _id: Types.ObjectId;
  reference: string;
  product: SpecialtyProduct;
  type: SpecialtyType;
  clientId: Types.ObjectId;
  ownerId: Types.ObjectId;
  gstRatePercent: string;
  dueDate: string;
  policyStart: string;
  policyEnd: string;
  fields: Map<string, string> | Record<string, string>;
  items: SpecialtyItemDoc[];
  covers: SpecialtyLineDoc[];
  excesses: SpecialtyLineDoc[];
  conditions: SpecialtyConditionDoc[];
  tables: SpecialtyTableDoc[];
  options: { id: string; label: string }[];
  hideRate: boolean;
  notes: string[];
  existing: SpecialtyExistingDoc | null;
  answers: Map<string, string> | Record<string, string>;
  /** What the case prints; missing on older cases (DEFAULT_PRINT_OPTIONS). */
  print?: PrintOptions;
  /** One more each time the Data Sheet changes after its RFQ has gone out; 1 when missing. */
  dataSheetVersion?: number;
  rfqInsurers: SpecialtyRfqInsurerDoc[];
  quotes: SpecialtyQuoteDoc[];
  recommendedInsurerId: Types.ObjectId | null;
  placement: SpecialtyPlacementDoc | null;
  remarks: string | null;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const nullableString = { type: String, default: null };
const strict = { _id: false, strict: 'throw' } as const;

const itemSchema = new Schema<SpecialtyItemDoc>(
  {
    id: { type: String, required: true },
    group: nullableString,
    label: { type: String, required: true },
    detail: nullableString,
    existing: nullableString,
    proposed: nullableString,
    inTotal: { type: Boolean, required: true },
  },
  strict,
);

const lineSchema = new Schema<SpecialtyLineDoc>(
  {
    id: { type: String, required: true },
    group: nullableString,
    label: { type: String, required: true },
    existing: nullableString,
    proposed: nullableString,
  },
  strict,
);

const conditionSchema = new Schema<SpecialtyConditionDoc>(
  {
    id: { type: String, required: true },
    group: nullableString,
    label: { type: String, required: true },
    detail: nullableString,
    existing: { type: Boolean, default: undefined },
    proposed: { type: Boolean, default: undefined },
  },
  strict,
);

const tableSchema = new Schema<SpecialtyTableDoc>(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    columns: { type: [String], default: [] },
    rows: { type: [[String]], default: [] },
    valueColumn: { type: Number, default: null },
    itemId: nullableString,
  },
  strict,
);

const optionSchema = new Schema(
  { id: { type: String, required: true }, label: { type: String, required: true } },
  strict,
);

const existingSchema = new Schema<SpecialtyExistingDoc>(
  {
    policyNumber: nullableString,
    insurer: nullableString,
    sumInsured: nullableString,
    premium: nullableString,
    policyPeriod: nullableString,
    projectCompletion: nullableString,
    policyExtension: nullableString,
    claims: nullableString,
    changes: nullableString,
  },
  strict,
);

const premiumSchema = new Schema<SpecialtyPremiumDoc>(
  {
    optionId: { type: String, required: true },
    rate: nullableString,
    netPremium: nullableString,
    stampDuty: nullableString,
    installments: { type: [String], default: [] },
  },
  strict,
);

const quoteSchema = new Schema<SpecialtyQuoteDoc>(
  {
    insurerId: { type: Schema.Types.ObjectId, ref: 'Insurer', required: true },
    paymentInFavourOf: nullableString,
    premiums: { type: [premiumSchema], default: [] },
    responses: { type: Map, of: String, default: {} },
    accepted: { type: [String], default: [] },
    extraConditions: { type: [String], default: [] },
  },
  strict,
);

const rfqInsurerSchema = new Schema<SpecialtyRfqInsurerDoc>(
  {
    insurerId: { type: Schema.Types.ObjectId, ref: 'Insurer', required: true },
    sentOn: nullableString,
  },
  strict,
);

const placementSchema = new Schema<SpecialtyPlacementDoc>(
  {
    insurerId: { type: Schema.Types.ObjectId, ref: 'Insurer', required: true },
    optionId: { type: String, required: true },
    policyNumber: nullableString,
    policyStart: nullableString,
    policyEnd: nullableString,
    updatedAt: { type: Date, required: true },
  },
  strict,
);

const specialtyCaseSchema = new Schema<SpecialtyCaseDoc>(
  {
    reference: { type: String, required: true },
    product: { type: String, enum: SPECIALTY_PRODUCTS, required: true },
    type: { type: String, enum: SPECIALTY_TYPES, required: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    gstRatePercent: { type: String, required: true },
    dueDate: { type: String, required: true },
    policyStart: { type: String, required: true },
    policyEnd: { type: String, required: true },
    fields: { type: Map, of: String, default: {} },
    items: { type: [itemSchema], default: [] },
    covers: { type: [lineSchema], default: [] },
    excesses: { type: [lineSchema], default: [] },
    conditions: { type: [conditionSchema], default: [] },
    tables: { type: [tableSchema], default: [] },
    options: { type: [optionSchema], default: [] },
    hideRate: { type: Boolean, default: false },
    notes: { type: [String], default: [] },
    existing: { type: existingSchema, default: null },
    answers: { type: Map, of: String, default: {} },
    print: { type: printOptionsSchema, default: undefined },
    dataSheetVersion: { type: Number, default: undefined, min: 1 },
    rfqInsurers: { type: [rfqInsurerSchema], default: [] },
    quotes: { type: [quoteSchema], default: [] },
    recommendedInsurerId: { type: Schema.Types.ObjectId, ref: 'Insurer', default: null },
    placement: { type: placementSchema, default: null },
    remarks: nullableString,
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { collection: 'specialty_cases', timestamps: true, strict: 'throw' },
);

specialtyCaseSchema.index({ reference: 1 }, { unique: true });
specialtyCaseSchema.index({ product: 1, updatedAt: -1 });
specialtyCaseSchema.index({ updatedAt: -1 });

export const SpecialtyCaseModel = model<SpecialtyCaseDoc>('SpecialtyCase', specialtyCaseSchema);
