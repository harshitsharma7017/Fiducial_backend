import {
  LIABILITY_PRODUCTS,
  LIABILITY_TYPES,
  type PrintOptions,
  type LiabilityProduct,
  type LiabilityType,
} from '../../shared/index.ts';
import { Schema, model, type Types } from 'mongoose';
import { printOptionsSchema } from '../data-sheet-versions/data-sheet-versions.ts';

// A liability case (Public, Product, CGL, D&O, PI, E&O, Cyber & Crime): the Data Sheet (the
// policy period, limit options, the RFQ's deductibles, coverages, exclusions and subjectivities,
// the policy in force, and the proposal form's answers) and the insurers' quotes. Amounts are
// kept as strings of rupees, exactly as entered.

export interface LiabilityTermDoc {
  id: string;
  group: string | null;
  label: string;
  existing: string | null;
  proposed: string | null;
}

export interface LiabilityOptionDoc {
  id: string;
  label: string;
  limit: string | null;
}

export interface LiabilityVariantDoc {
  id: string;
  label: string;
}

export interface LiabilityLiftDoc {
  id: string;
  location: string | null;
  count: string | null;
  make: string | null;
  serialNo: string | null;
  yearOfMake: string | null;
  persons: string | null;
  capacity: string | null;
}

export interface LiabilityExistingDoc {
  policyNumber: string | null;
  insurer: string | null;
  limit: string | null;
  netPremium: string | null;
  claims: string | null;
  changes: string | null;
}

export interface LiabilityQuoteDoc {
  insurerId: Types.ObjectId;
  paymentInFavourOf: string | null;
  premiums: { optionId: string; variantId: string | null; netPremium: string | null }[];
  responses: Map<string, string> | Record<string, string>;
}

export interface LiabilityRfqInsurerDoc {
  insurerId: Types.ObjectId;
  sentOn: string | null;
}

export interface LiabilityPlacementDoc {
  insurerId: Types.ObjectId;
  optionId: string;
  variantId: string | null;
  policyNumber: string | null;
  policyStart: string | null;
  policyEnd: string | null;
  updatedAt: Date;
}

export interface LiabilityCaseDoc {
  _id: Types.ObjectId;
  reference: string;
  product: LiabilityProduct;
  type: LiabilityType;
  clientId: Types.ObjectId;
  ownerId: Types.ObjectId;
  gstRatePercent: string;
  dueDate: string;
  policyStart: string;
  policyEnd: string;
  natureOfBusiness: string | null;
  website: string | null;
  riskLocations: string[];
  options: LiabilityOptionDoc[];
  variants: LiabilityVariantDoc[];
  deductibles: LiabilityTermDoc[];
  coverages: LiabilityTermDoc[];
  exclusions: LiabilityTermDoc[];
  subjectivities: string[];
  lifts: LiabilityLiftDoc[];
  existing: LiabilityExistingDoc | null;
  answers: Map<string, string> | Record<string, string>;
  /** What the case prints; missing on older cases (DEFAULT_PRINT_OPTIONS). */
  print?: PrintOptions;
  /** One more each time the Data Sheet changes after its RFQ has gone out; 1 when missing. */
  dataSheetVersion?: number;
  rfqInsurers: LiabilityRfqInsurerDoc[];
  quotes: LiabilityQuoteDoc[];
  recommendedInsurerId: Types.ObjectId | null;
  placement: LiabilityPlacementDoc | null;
  remarks: string | null;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const nullableString = { type: String, default: null };
const strict = { _id: false, strict: 'throw' } as const;

const termSchema = new Schema<LiabilityTermDoc>(
  {
    id: { type: String, required: true },
    group: nullableString,
    label: { type: String, required: true },
    existing: nullableString,
    proposed: nullableString,
  },
  strict,
);

const optionSchema = new Schema<LiabilityOptionDoc>(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    limit: nullableString,
  },
  strict,
);

const variantSchema = new Schema<LiabilityVariantDoc>(
  { id: { type: String, required: true }, label: { type: String, required: true } },
  strict,
);

const liftSchema = new Schema<LiabilityLiftDoc>(
  {
    id: { type: String, required: true },
    location: nullableString,
    count: nullableString,
    make: nullableString,
    serialNo: nullableString,
    yearOfMake: nullableString,
    persons: nullableString,
    capacity: nullableString,
  },
  strict,
);

const existingSchema = new Schema<LiabilityExistingDoc>(
  {
    policyNumber: nullableString,
    insurer: nullableString,
    limit: nullableString,
    netPremium: nullableString,
    claims: nullableString,
    changes: nullableString,
  },
  strict,
);

const quoteSchema = new Schema<LiabilityQuoteDoc>(
  {
    insurerId: { type: Schema.Types.ObjectId, ref: 'Insurer', required: true },
    paymentInFavourOf: nullableString,
    premiums: {
      type: [
        new Schema(
          {
            optionId: { type: String, required: true },
            variantId: nullableString,
            netPremium: nullableString,
          },
          strict,
        ),
      ],
      default: [],
    },
    responses: { type: Map, of: String, default: {} },
  },
  strict,
);

const rfqInsurerSchema = new Schema<LiabilityRfqInsurerDoc>(
  {
    insurerId: { type: Schema.Types.ObjectId, ref: 'Insurer', required: true },
    sentOn: nullableString,
  },
  strict,
);

const placementSchema = new Schema<LiabilityPlacementDoc>(
  {
    insurerId: { type: Schema.Types.ObjectId, ref: 'Insurer', required: true },
    optionId: { type: String, required: true },
    variantId: nullableString,
    policyNumber: nullableString,
    policyStart: nullableString,
    policyEnd: nullableString,
    updatedAt: { type: Date, required: true },
  },
  strict,
);

const liabilityCaseSchema = new Schema<LiabilityCaseDoc>(
  {
    reference: { type: String, required: true },
    product: { type: String, enum: LIABILITY_PRODUCTS, required: true },
    type: { type: String, enum: LIABILITY_TYPES, required: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    gstRatePercent: { type: String, required: true },
    dueDate: { type: String, required: true },
    policyStart: { type: String, required: true },
    policyEnd: { type: String, required: true },
    natureOfBusiness: nullableString,
    website: nullableString,
    riskLocations: { type: [String], default: [] },
    options: { type: [optionSchema], default: [] },
    variants: { type: [variantSchema], default: [] },
    deductibles: { type: [termSchema], default: [] },
    coverages: { type: [termSchema], default: [] },
    exclusions: { type: [termSchema], default: [] },
    subjectivities: { type: [String], default: [] },
    lifts: { type: [liftSchema], default: [] },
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
  { collection: 'liability_cases', timestamps: true, strict: 'throw' },
);

liabilityCaseSchema.index({ reference: 1 }, { unique: true });
liabilityCaseSchema.index({ product: 1, updatedAt: -1 });
liabilityCaseSchema.index({ updatedAt: -1 });

export const LiabilityCaseModel = model<LiabilityCaseDoc>('LiabilityCase', liabilityCaseSchema);
