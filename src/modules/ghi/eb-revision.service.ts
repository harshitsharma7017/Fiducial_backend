import {
  AUDIT_ACTIONS,
  PDF_CONTENT_TYPE,
  XLSX_CONTENT_TYPE,
  type DataSheetVersionsResponse,
  type GhiCensusSummary,
} from '../../shared/index.ts';
import type { mongo, Types } from 'mongoose';
import {
  dataSheetVersion,
  dataSheetVersions,
  keepDataSheetVersion,
  sheetFieldsOf,
} from '../data-sheet-versions/data-sheet-versions.ts';
import { toEbCaseRecord } from './eb-cases.service.ts';
import { ebDataSheetDocument } from './eb-documents.ts';
import { summaryOf } from './eb-members.service.ts';
import { GhiCaseModel, type GhiCaseDoc } from './ghi-case.model.ts';
import {
  assertEditable,
  auditCase,
  isIssued,
  loadCase,
  loadSummary,
  returnToStage,
  sheetVersionOf,
  toCaseRecord,
  type Actor,
} from './ghi-common.ts';
import { dataSheetDocument } from './ghi-documents.ts';
import { caseLetterhead } from './ghi-rfq.service.ts';
import { toPdf, toXlsx } from './ghi-sheet.ts';
import { productOf, type CaseScope } from './products/profile.ts';

// The versions of an Employee Benefits Data Sheet, as on the other lines (client review, 28 Dec
// 2026). What the insurers were asked is the Data Sheet with the plan, the age bands and the
// census: the first change to any of them after the RFQ has gone out makes the next version. The
// one it replaces is kept with its census summary (never the members: the census as sent is in
// that RFQ version's files), and the case goes back for a new RFQ.

/** The case's fields that make its Data Sheet, as an earlier version keeps them. */
const SHEET_FIELDS = [
  'requirements',
  'requirementsSaved',
  'requirementsRevision',
  'censusRevision',
  'planAssignment',
  'ageBandSelection',
  'policyStart',
  'policyEnd',
  'dueDate',
  'existingInsurer',
  'existingPolicyNumber',
  'insurers',
] as const satisfies readonly (keyof GhiCaseDoc)[];

const summaryNow = (doc: GhiCaseDoc, session?: mongo.ClientSession): Promise<GhiCensusSummary> =>
  productOf(doc) === 'GMC' ? loadSummary(doc, session) : summaryOf(doc, session);

/**
 * Makes a case ready for a change to what the insurers were asked, in the transaction that makes
 * the change. Before the RFQ has gone out there is nothing to do. After it, the next version
 * starts: the insurers have not been sent it, so they are Not sent again (one that declined stays
 * declined), and the case goes back to Data Sheet for its RFQ.
 */
export async function openForRevision(
  caseId: Types.ObjectId,
  scope: CaseScope,
  actorId: Types.ObjectId,
  session: mongo.ClientSession,
): Promise<void> {
  const doc = await loadCase(caseId.toHexString(), session, scope);
  assertEditable(doc);
  if (!isIssued(doc)) return;
  const version = sheetVersionOf(doc);
  await keepDataSheetVersion(
    {
      line: 'EB',
      caseId,
      version,
      sheet: {
        ...sheetFieldsOf(doc, SHEET_FIELDS),
        censusSummary: await summaryNow(doc, session),
      },
      replacedBy: actorId,
    },
    session,
  );
  await GhiCaseModel.updateOne(
    { _id: caseId },
    {
      $set: {
        dataSheetVersion: version + 1,
        insurers: doc.insurers.map((insurer) => ({
          ...insurer,
          status: insurer.status === 'DECLINED' ? insurer.status : ('NOT_SENT' as const),
          sentVia: null,
          sentAt: null,
          sentBy: null,
          dueDate: null,
          lastDispatch: null,
        })),
        updatedBy: actorId,
      },
      $push: {
        activity: {
          at: new Date(),
          actorId,
          message: `Data Sheet revised: version ${version + 1}. The RFQ is to be generated and sent again`,
        },
      },
    },
    { session },
  );
  await returnToStage(
    caseId,
    'DATA_SHEET',
    ['RFQ', 'QCR', 'APPROVAL', 'FINAL_QCR'],
    actorId,
    session,
  );
}

/** The case with a version's Data Sheet in place of its current one. */
export async function caseAtSheet(doc: GhiCaseDoc, version?: number): Promise<GhiCaseDoc> {
  if (version === undefined || version === sheetVersionOf(doc)) return doc;
  const { censusSummary: _censusSummary, ...sheet } = await dataSheetVersion(
    'EB',
    doc._id,
    version,
  );
  // What the version did not have is missing from it, not taken from the current Data Sheet.
  return {
    ...doc,
    planAssignment: undefined,
    ageBandSelection: undefined,
    ...sheet,
    dataSheetVersion: version,
  };
}

/** The census summary a version of the Data Sheet went out with; the current one's is as of now. */
export async function summaryAtSheet(doc: GhiCaseDoc, version?: number): Promise<GhiCensusSummary> {
  if (version === undefined || version === sheetVersionOf(doc)) return summaryNow(doc);
  return (await dataSheetVersion('EB', doc._id, version)).censusSummary as GhiCensusSummary;
}

export async function ebDataSheetVersions(
  scope: CaseScope,
  id: string,
): Promise<DataSheetVersionsResponse> {
  const doc = await loadCase(id, undefined, scope);
  return dataSheetVersions('EB', doc._id, sheetVersionOf(doc));
}

/** The Data Sheet as Excel or PDF, the current version unless an earlier one is named. */
export async function ebDataSheetFile(
  scope: CaseScope,
  id: string,
  format: 'xlsx' | 'pdf',
  actor: Actor,
  version?: number,
): Promise<{ fileName: string; contentType: string; data: Buffer }> {
  const doc = await loadCase(id, undefined, scope);
  const [sheet, summary] = await Promise.all([
    caseAtSheet(doc, version),
    summaryAtSheet(doc, version),
  ]);
  const model =
    productOf(doc) === 'GMC'
      ? dataSheetDocument(await toCaseRecord(sheet), summary)
      : ebDataSheetDocument(await toEbCaseRecord(sheet), summary);
  const pdf = format === 'pdf';
  const data = pdf ? await toPdf(model, await caseLetterhead()) : await toXlsx(model);
  await auditCase(
    actor,
    AUDIT_ACTIONS.GHI_DATA_SHEET_DOWNLOADED,
    id,
    null,
    { version: sheetVersionOf(sheet), format },
    undefined,
    scope,
  );
  return {
    fileName: `${model.fileBase}.${format}`,
    contentType: pdf ? PDF_CONTENT_TYPE : XLSX_CONTENT_TYPE,
    data,
  };
}
