import {
  ERROR_CODES,
  PRINT_OPTION_KEYS,
  type DataSheetVersionsResponse,
  type PrintOptions,
} from '../../shared/index.ts';
import { isDeepStrictEqual } from 'node:util';
import { Schema, model, type Types, type mongo } from 'mongoose';
import { conflict, notFound } from '../../lib/errors.ts';
import { UserModel } from '../users/user.model.ts';

// The earlier versions of a case's Data Sheet (client review, 28 Dec 2026). A Data Sheet saved
// after its RFQ has gone out becomes version 2, 3 and so on; the one it replaces is kept here as
// it was, so what the insurers quoted on can always be seen again. One collection for every line.

export type DataSheetLine = 'PROPERTY' | 'LIABILITY' | 'SPECIALTY' | 'WC' | 'EB';

interface DataSheetVersionDoc {
  _id: Types.ObjectId;
  line: DataSheetLine;
  caseId: Types.ObjectId;
  version: number;
  /** The case's Data Sheet fields as they were stored. */
  sheet: Record<string, unknown>;
  replacedAt: Date;
  replacedBy: Types.ObjectId;
}

const versionSchema = new Schema<DataSheetVersionDoc>(
  {
    line: {
      type: String,
      enum: ['PROPERTY', 'LIABILITY', 'SPECIALTY', 'WC', 'EB'],
      required: true,
    },
    caseId: { type: Schema.Types.ObjectId, required: true },
    version: { type: Number, required: true, min: 1 },
    sheet: { type: Schema.Types.Mixed, required: true },
    replacedAt: { type: Date, required: true },
    replacedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { collection: 'data_sheet_versions', strict: 'throw', minimize: false, versionKey: false },
);
// One of each version per case: two people revising at once cannot both make version 2.
versionSchema.index({ line: 1, caseId: 1, version: 1 }, { unique: true });

/** What a case prints, as stored; missing on cases older than the options. */
export const printOptionsSchema = new Schema<PrintOptions>(
  Object.fromEntries(PRINT_OPTION_KEYS.map((key) => [key, { type: Boolean, required: true }])),
  { _id: false },
);

export const DataSheetVersionModel = model<DataSheetVersionDoc>('DataSheetVersion', versionSchema);

/** Keeps the Data Sheet a new version replaces, in the transaction that saves the new one. */
export async function keepDataSheetVersion(
  entry: {
    line: DataSheetLine;
    caseId: Types.ObjectId;
    version: number;
    sheet: Record<string, unknown>;
    replacedBy: Types.ObjectId;
  },
  session: mongo.ClientSession,
): Promise<void> {
  await DataSheetVersionModel.create([{ ...entry, replacedAt: new Date() }], { session });
}

export async function dataSheetVersions(
  line: DataSheetLine,
  caseId: Types.ObjectId,
  current: number,
): Promise<DataSheetVersionsResponse> {
  const docs = await DataSheetVersionModel.find({ line, caseId }, { sheet: 0 })
    .sort({ version: -1 })
    .lean();
  const users = await UserModel.find(
    { _id: { $in: docs.map((doc) => doc.replacedBy) } },
    { name: 1 },
  ).lean();
  const names = new Map(users.map((user) => [user._id.toHexString(), user.name]));
  return {
    current,
    items: docs.map((doc) => ({
      version: doc.version,
      replacedAt: doc.replacedAt.toISOString(),
      replacedBy: names.get(doc.replacedBy.toHexString()) ?? 'Unknown user',
    })),
  };
}

/** The stored Data Sheet fields of an earlier version. */
export async function dataSheetVersion(
  line: DataSheetLine,
  caseId: Types.ObjectId,
  version: number,
): Promise<Record<string, unknown>> {
  const doc = await DataSheetVersionModel.findOne({ line, caseId, version }).lean();
  if (!doc) throw notFound(`This case has no Data Sheet version ${version}`);
  return doc.sheet;
}

/** The named fields of a case, as the version keeps them. */
export function sheetFieldsOf<T extends object>(doc: T, fields: readonly (keyof T)[]) {
  return Object.fromEntries(
    fields.flatMap((field) => (doc[field] === undefined ? [] : [[field, doc[field]]])),
  );
}

/** A Liability, Specialty or WC case, as far as its Data Sheet's versions go. */
interface VersionedCase {
  _id: Types.ObjectId;
  dataSheetVersion?: number;
  rfqInsurers?: { insurerId: Types.ObjectId; sentOn: string | null }[];
}

/** What the insurers see of a Data Sheet: the lowest premium is a line of the QCR only. */
function askedFor(source: object, fields: readonly string[]) {
  const values = source as Record<string, unknown>;
  return Object.fromEntries(
    fields.map((field) => {
      if (field !== 'print') return [field, values[field] ?? null];
      const { lowestPremium: _lowestPremium, ...print } = values.print as PrintOptions;
      return [field, print];
    }),
  );
}

/**
 * How a saved Data Sheet is stored: as a plain edit until its RFQ has gone to an insurer; after
 * that a change makes it the next version, keeps the one it replaces (with the dates it was
 * sent), and clears the sent dates, as the revised RFQ has yet to go out. `record` is the case as
 * the API returned it, `sheet` the Data Sheet about to be saved.
 */
export function reviseDataSheet(
  line: DataSheetLine,
  doc: VersionedCase,
  record: object,
  sheet: object,
  replacedBy: Types.ObjectId,
) {
  const version = doc.dataSheetVersion ?? 1;
  const insurers = doc.rfqInsurers ?? [];
  const fields = Object.keys(sheet);
  const revised =
    insurers.some((insurer) => insurer.sentOn !== null) &&
    !isDeepStrictEqual(askedFor(record, fields), askedFor(sheet, fields));
  return {
    set: revised
      ? {
          dataSheetVersion: version + 1,
          rfqInsurers: insurers.map((insurer) => ({ ...insurer, sentOn: null })),
        }
      : {},
    /** Two people revising at once cannot both make the next version. */
    guard: revised ? { dataSheetVersion: doc.dataSheetVersion ?? null } : {},
    async keep(matched: number, session: mongo.ClientSession): Promise<void> {
      if (!revised) return;
      if (matched === 0) {
        throw conflict(
          ERROR_CODES.CONFLICT,
          'Someone else revised this Data Sheet while you were working. Reload the case and try again.',
        );
      }
      await keepDataSheetVersion(
        {
          line,
          caseId: doc._id,
          version,
          sheet: sheetFieldsOf<Record<string, unknown>>({ ...doc }, [...fields, 'rfqInsurers']),
          replacedBy,
        },
        session,
      );
    },
  };
}

/** The case with an earlier version's Data Sheet in place of its current one. */
export async function caseAtVersion<T extends VersionedCase>(
  line: DataSheetLine,
  doc: T,
  version: number | undefined,
): Promise<T> {
  if (version === undefined || version === (doc.dataSheetVersion ?? 1)) return doc;
  // Options added since then are missing from the version, not taken from the current Data Sheet.
  return {
    ...doc,
    print: undefined,
    ...(await dataSheetVersion(line, doc._id, version)),
    dataSheetVersion: version,
  };
}
