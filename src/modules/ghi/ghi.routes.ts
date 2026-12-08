import {
  AssignEbPlanRequestSchema,
  GhiImportPreviewQuerySchema,
  CloseGhiCaseRequestSchema,
  CommitGhiImportRequestSchema,
  CorrectGhiImportRowRequestSchema,
  CreateGhiCaseRequestSchema,
  DeclineGhiInsurerRequestSchema,
  GhiCaseListQuerySchema,
  GhiCaseListResponseSchema,
  GhiCaseParamsSchema,
  GhiCaseRecordSchema,
  GhiCensusImportSchema,
  GhiCensusIssueSchema,
  GhiCensusSummarySchema,
  GhiCensusUploadQuerySchema,
  GhiCommitResultSchema,
  GhiFileListResponseSchema,
  GhiFileParamsSchema,
  GhiFileSchema,
  GhiFileUploadQuerySchema,
  GhiImportListResponseSchema,
  GhiImportParamsSchema,
  GhiImportRowParamsSchema,
  GhiInsurerParamsSchema,
  GhiMemberInputSchema,
  GhiMemberListQuerySchema,
  GhiMemberListResponseSchema,
  GhiMemberParamsSchema,
  GhiMemberSchema,
  GhiRequirementsInputSchema,
  MAX_GHI_CENSUS_BYTES,
  MAX_QUOTE_ATTACHMENT_BYTES,
  QUOTE_ATTACHMENT_TYPES,
  SetGhiInsurersRequestSchema,
  UpdateGhiCaseRequestSchema,
  XLSX_CONTENT_TYPE,
  CompanyDetailsImportQuerySchema,
  ClaimsImportSchema,
  CompanyDetailsImportSchema,
  MAX_COMPANY_DETAILS_BYTES,
} from '../../shared/index.ts';
import express, { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { documentRoute, errorResponses } from '../../lib/openapi.ts';
import { authenticate } from '../../middleware/auth.ts';
import { currentUser, requirePermission } from '../../middleware/require-permission.ts';
import { gmcRawCensus, hiddenFields, redactGhiMember } from './member-redaction.ts';
import { route } from '../../middleware/validate.ts';
import {
  addMember,
  censusIssues,
  censusSummary,
  commitImport,
  correctImportRow,
  deleteMember,
  discardImport,
  getImport,
  importErrorReport,
  listImports,
  listMembers,
  updateMember,
  uploadCensus,
} from './census.service.ts';
import { buildCensusTemplate } from './census-workbook.ts';
import {
  closeCase,
  createCase,
  declineInsurer,
  getCase,
  listCases,
  saveRequirements,
  setInsurers,
  updateCase,
} from './ghi-cases.service.ts';
import { loadCase, type Actor } from './ghi-common.ts';
import { claimsTemplate, importClaims } from './claims-excel.ts';
import { companyDetailsTemplate, importCompanyDetails } from './company-details.ts';
import { caseFile, listFiles, uploadFile } from './ghi-files.service.ts';
import { assignPlan } from './eb-plan-assignment.service.ts';
import { GMC_SCOPE } from './products/profile.ts';

// Group health cases (G1 to G3) under /api/v1/ghi. They use the proposal permissions, as a GHI
// case is a proposal of another line of business: viewing gmc.view, creating
// gmc.create, the Data Sheet, census, insurers and files gmc.edit.

export function actorOf(req: Request): Actor {
  return { id: currentUser(req).id, requestId: req.requestId };
}

/** Sends a file with a safe download name. */
export function sendFile(
  res: Response,
  file: { fileName: string; contentType: string; data: Buffer },
) {
  res.setHeader('Content-Type', file.contentType);
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${file.fileName.replace(/[^\w.\-+ ]/g, '_')}"`,
  );
  res.send(file.data);
}

export function createGhiRouter(options: { jwtSecret: string; gstRatePercent: string }): Router {
  const router = Router();
  router.use(authenticate(options));
  const view = requirePermission('gmc.view');
  const edit = requirePermission('gmc.edit');
  const rawCensus = gmcRawCensus();

  router.get(
    '/cases',
    view,
    route({ query: GhiCaseListQuerySchema }, async ({ query }, _req, res) => {
      res.json(await listCases(query));
    }),
  );
  router.post(
    '/cases',
    requirePermission('gmc.create'),
    route({ body: CreateGhiCaseRequestSchema }, async ({ body }, req, res) => {
      res
        .status(201)
        .json(
          await createCase(body, actorOf(req), { defaultGstRatePercent: options.gstRatePercent }),
        );
    }),
  );
  router.get(
    '/cases/:id',
    view,
    route({ params: GhiCaseParamsSchema }, async ({ params }, _req, res) => {
      res.json(await getCase(params.id));
    }),
  );
  router.put(
    '/cases/:id',
    edit,
    route(
      { params: GhiCaseParamsSchema, body: UpdateGhiCaseRequestSchema },
      async ({ params, body }, req, res) => {
        res.json(await updateCase(params.id, body, actorOf(req)));
      },
    ),
  );
  router.post(
    '/cases/:id/close',
    edit,
    route(
      { params: GhiCaseParamsSchema, body: CloseGhiCaseRequestSchema },
      async ({ params, body }, req, res) => {
        res.json(await closeCase(params.id, body.reason, actorOf(req)));
      },
    ),
  );
  router.put(
    '/cases/:id/requirements',
    edit,
    route(
      { params: GhiCaseParamsSchema, body: GhiRequirementsInputSchema },
      async ({ params, body }, req, res) => {
        res.json(await saveRequirements(params.id, body, actorOf(req)));
      },
    ),
  );
  router.put(
    '/cases/:id/plan',
    edit,
    route(
      { params: GhiCaseParamsSchema, body: AssignEbPlanRequestSchema },
      async ({ params, body }, req, res) => {
        await assignPlan(GMC_SCOPE, params.id, body.planId, actorOf(req));
        res.json(await getCase(params.id));
      },
    ),
  );
  router.put(
    '/cases/:id/insurers',
    edit,
    route(
      { params: GhiCaseParamsSchema, body: SetGhiInsurersRequestSchema },
      async ({ params, body }, req, res) => {
        res.json(await setInsurers(params.id, body, actorOf(req)));
      },
    ),
  );
  router.post(
    '/cases/:id/insurers/:insurerId/decline',
    edit,
    route(
      { params: GhiInsurerParamsSchema, body: DeclineGhiInsurerRequestSchema },
      async ({ params, body }, req, res) => {
        res.json(await declineInsurer(params.id, params.insurerId, body.reason, actorOf(req)));
      },
    ),
  );

  // Census (G3, G4)
  router.get(
    '/census-template',
    view,
    route({}, async (_input, _req, res) => {
      sendFile(res, {
        fileName: 'GHI-Census-Template.xlsx',
        contentType: XLSX_CONTENT_TYPE,
        data: await buildCensusTemplate(),
      });
    }),
  );
  router.get(
    '/cases/:id/members',
    view,
    route(
      { params: GhiCaseParamsSchema, query: GhiMemberListQuerySchema },
      async ({ params, query }, req, res) => {
        const list = await listMembers(params.id, query);
        const hidden = hiddenFields(req);
        res.json({ ...list, items: list.items.map((member) => redactGhiMember(member, hidden)) });
      },
    ),
  );
  router.post(
    '/cases/:id/members',
    edit,
    ...rawCensus,
    route(
      { params: GhiCaseParamsSchema, body: GhiMemberInputSchema },
      async ({ params, body }, req, res) => {
        res.status(201).json(await addMember(params.id, body, actorOf(req)));
      },
    ),
  );
  router.put(
    '/cases/:id/members/:memberId',
    edit,
    ...rawCensus,
    route(
      { params: GhiMemberParamsSchema, body: GhiMemberInputSchema },
      async ({ params, body }, req, res) => {
        res.json(await updateMember(params.id, params.memberId, body, actorOf(req)));
      },
    ),
  );
  router.delete(
    '/cases/:id/members/:memberId',
    edit,
    route({ params: GhiMemberParamsSchema }, async ({ params }, req, res) => {
      await deleteMember(params.id, params.memberId, actorOf(req));
      res.status(204).end();
    }),
  );
  router.get(
    '/cases/:id/census/summary',
    view,
    route({ params: GhiCaseParamsSchema }, async ({ params }, _req, res) => {
      res.json(await censusSummary(params.id));
    }),
  );
  router.get(
    '/cases/:id/census/issues',
    view,
    route({ params: GhiCaseParamsSchema }, async ({ params }, req, res) => {
      const hidden = hiddenFields(req);
      const items = await censusIssues(await loadCase(params.id));
      res.json({
        items: items.map((item) => ({ ...item, member: redactGhiMember(item.member, hidden) })),
      });
    }),
  );
  router.get(
    '/cases/:id/census/imports',
    view,
    route({ params: GhiCaseParamsSchema }, async ({ params }, _req, res) => {
      res.json(await listImports(params.id));
    }),
  );
  router.post(
    '/cases/:id/census/imports',
    edit,
    ...rawCensus,
    express.raw({
      type: [XLSX_CONTENT_TYPE, 'application/octet-stream'],
      limit: MAX_GHI_CENSUS_BYTES,
    }),
    route(
      {
        params: GhiCaseParamsSchema,
        query: GhiCensusUploadQuerySchema,
        body: z.instanceof(Buffer, { error: 'Upload the census workbook as the request body' }),
      },
      async ({ params, query, body }, req, res) => {
        res.status(201).json(await uploadCensus(params.id, body, query.fileName, actorOf(req)));
      },
    ),
  );
  router.get(
    '/cases/:id/census/imports/:importId',
    view,
    ...rawCensus,
    route(
      { params: GhiImportParamsSchema, query: GhiImportPreviewQuerySchema },
      async ({ params, query }, _req, res) => {
        res.json(await getImport(params.id, params.importId, query.mode));
      },
    ),
  );
  router.get(
    '/cases/:id/census/imports/:importId/error-report',
    view,
    requirePermission('census.export'),
    route(
      { params: GhiImportParamsSchema, query: GhiImportPreviewQuerySchema },
      async ({ params, query }, req, res) => {
        const file = await importErrorReport(params.id, params.importId, actorOf(req), query.mode);
        res.setHeader('Cache-Control', 'no-store');
        sendFile(res, { ...file, contentType: XLSX_CONTENT_TYPE });
      },
    ),
  );
  router.put(
    '/cases/:id/census/imports/:importId/rows/:row',
    edit,
    ...rawCensus,
    route(
      { params: GhiImportRowParamsSchema, body: CorrectGhiImportRowRequestSchema },
      async ({ params, body }, req, res) => {
        res.json(
          await correctImportRow(params.id, params.importId, params.row, body.values, actorOf(req)),
        );
      },
    ),
  );
  router.post(
    '/cases/:id/census/imports/:importId/commit',
    edit,
    ...rawCensus,
    route(
      { params: GhiImportParamsSchema, body: CommitGhiImportRequestSchema },
      async ({ params, body }, req, res) => {
        res.json(
          await commitImport(params.id, params.importId, body.policy, actorOf(req), body.mode),
        );
      },
    ),
  );
  router.post(
    '/cases/:id/census/imports/:importId/discard',
    edit,
    route({ params: GhiImportParamsSchema }, async ({ params }, req, res) => {
      res.json(await discardImport(params.id, params.importId, actorOf(req)));
    }),
  );

  // Company details from Excel (alteration 3/11/2026): the template, filled with the case's
  // values, and its import (the values go to the form; the workbook is kept with the files).
  router.get(
    '/cases/:id/company-details/template',
    view,
    route({ params: GhiCaseParamsSchema }, async ({ params }, _req, res) => {
      const file = await companyDetailsTemplate(params.id);
      res.setHeader('Cache-Control', 'no-store');
      sendFile(res, { ...file, contentType: XLSX_CONTENT_TYPE });
    }),
  );
  router.post(
    '/cases/:id/company-details',
    edit,
    express.raw({ type: () => true, limit: MAX_COMPANY_DETAILS_BYTES }),
    route(
      {
        params: GhiCaseParamsSchema,
        query: CompanyDetailsImportQuerySchema,
        body: z.instanceof(Buffer, { error: 'Upload the workbook as the request body' }),
      },
      async ({ params, query, body }, req, res) => {
        res.json(await importCompanyDetails(params.id, query.fileName, body, actorOf(req)));
      },
    ),
  );

  // Previous years' premium and claims from Excel: the template, filled with the case's years,
  // and its import (the rows go to the Data Sheet form; nothing is saved here).
  router.get(
    '/cases/:id/claims/template',
    view,
    route({ params: GhiCaseParamsSchema }, async ({ params }, _req, res) => {
      const file = await claimsTemplate(params.id);
      res.setHeader('Cache-Control', 'no-store');
      sendFile(res, { ...file, contentType: XLSX_CONTENT_TYPE });
    }),
  );
  router.post(
    '/cases/:id/claims/import',
    edit,
    express.raw({ type: () => true, limit: MAX_COMPANY_DETAILS_BYTES }),
    route(
      {
        params: GhiCaseParamsSchema,
        body: z.instanceof(Buffer, { error: 'Upload the workbook as the request body' }),
      },
      async ({ params, body }, _req, res) => {
        res.json(await importClaims(params.id, body));
      },
    ),
  );

  // Files kept on the case
  router.get(
    '/cases/:id/files',
    view,
    route({ params: GhiCaseParamsSchema }, async ({ params }, _req, res) => {
      res.json(await listFiles(params.id));
    }),
  );
  router.post(
    '/cases/:id/files',
    edit,
    express.raw({
      type: [...Object.keys(QUOTE_ATTACHMENT_TYPES), XLSX_CONTENT_TYPE, 'application/octet-stream'],
      limit: MAX_QUOTE_ATTACHMENT_BYTES,
    }),
    route(
      {
        params: GhiCaseParamsSchema,
        query: GhiFileUploadQuerySchema,
        body: z.instanceof(Buffer, { error: 'Upload the file as the request body' }),
      },
      async ({ params, query, body }, req, res) => {
        res
          .status(201)
          .json(await uploadFile(params.id, query.purpose, query.fileName, body, actorOf(req)));
      },
    ),
  );
  router.get(
    '/cases/:id/files/:fileId',
    view,
    route({ params: GhiFileParamsSchema }, async ({ params }, _req, res) => {
      sendFile(res, await caseFile(params.id, params.fileId));
    }),
  );

  return router;
}

const json = (schema: z.ZodType) => ({ content: { 'application/json': { schema } } });
const tags = ['Group health'];
const base = '/api/v1/ghi/cases/{id}';

for (const item of [
  {
    method: 'get',
    path: '/api/v1/ghi/cases',
    summary: 'List group health cases',
    permission: 'gmc.view',
    query: GhiCaseListQuerySchema,
    response: GhiCaseListResponseSchema,
  },
  {
    method: 'post',
    path: '/api/v1/ghi/cases',
    summary: 'Create a group health case (new business or renewal)',
    permission: 'gmc.create',
    body: CreateGhiCaseRequestSchema,
    response: GhiCaseRecordSchema,
    status: 201,
  },
  {
    method: 'get',
    path: base,
    summary: 'Get a group health case',
    permission: 'gmc.view',
    response: GhiCaseRecordSchema,
  },
  {
    method: 'put',
    path: base,
    summary: 'Change the case’s dates, staff and expiring policy',
    permission: 'gmc.edit',
    body: UpdateGhiCaseRequestSchema,
    response: GhiCaseRecordSchema,
  },
  {
    method: 'post',
    path: `${base}/close`,
    summary: 'Close the case (lost or not renewed)',
    permission: 'gmc.edit',
    body: CloseGhiCaseRequestSchema,
    response: GhiCaseRecordSchema,
  },
  {
    method: 'put',
    path: `${base}/requirements`,
    summary: 'Save the GHI Data Sheet (G2)',
    permission: 'gmc.edit',
    body: GhiRequirementsInputSchema,
    response: GhiCaseRecordSchema,
  },
  {
    method: 'put',
    path: `${base}/plan`,
    summary: 'Assign or change the family plan (N2; optional on GMC cases)',
    permission: 'gmc.edit',
    body: AssignEbPlanRequestSchema,
    response: GhiCaseRecordSchema,
  },
  {
    method: 'put',
    path: `${base}/insurers`,
    summary: 'Choose up to five insurers for the RFQ',
    permission: 'gmc.edit',
    body: SetGhiInsurersRequestSchema,
    response: GhiCaseRecordSchema,
  },
  {
    method: 'post',
    path: `${base}/insurers/{insurerId}/decline`,
    summary: 'Record that an insurer declined',
    permission: 'gmc.edit',
    body: DeclineGhiInsurerRequestSchema,
    response: GhiCaseRecordSchema,
  },
  {
    method: 'get',
    path: '/api/v1/ghi/census-template',
    summary: 'Download the census Excel template',
    permission: 'gmc.view',
    file: true,
  },
  {
    method: 'get',
    path: `${base}/members`,
    summary: 'Census members, searchable, with page numbers',
    permission: 'gmc.view',
    query: GhiMemberListQuerySchema,
    response: GhiMemberListResponseSchema,
  },
  {
    method: 'post',
    path: `${base}/members`,
    summary: 'Add a census member (checked against the family rules)',
    permission: 'gmc.edit',
    body: GhiMemberInputSchema,
    response: GhiMemberSchema,
    status: 201,
  },
  {
    method: 'put',
    path: `${base}/members/{memberId}`,
    summary: 'Edit a census member',
    permission: 'gmc.edit',
    body: GhiMemberInputSchema,
    response: GhiMemberSchema,
  },
  {
    method: 'delete',
    path: `${base}/members/{memberId}`,
    summary: 'Remove a census member',
    permission: 'gmc.edit',
    status: 204,
  },
  {
    method: 'get',
    path: `${base}/census/summary`,
    summary: 'Census summary (G4)',
    permission: 'gmc.view',
    response: GhiCensusSummarySchema,
  },
  {
    method: 'get',
    path: `${base}/census/issues`,
    summary: 'Members that no longer fit the Data Sheet',
    permission: 'gmc.view',
    response: z.object({
      items: z.array(z.object({ member: GhiMemberSchema, issues: z.array(GhiCensusIssueSchema) })),
    }),
  },
  {
    method: 'get',
    path: `${base}/census/imports`,
    summary: 'Census files uploaded to the case',
    permission: 'gmc.view',
    response: GhiImportListResponseSchema,
  },
  {
    method: 'post',
    path: `${base}/census/imports`,
    summary: 'Upload and check a census file (nothing is imported yet)',
    permission: 'gmc.edit',
    query: GhiCensusUploadQuerySchema,
    response: GhiCensusImportSchema,
    status: 201,
    upload: XLSX_CONTENT_TYPE,
  },
  {
    method: 'get',
    path: `${base}/census/imports/{importId}`,
    summary: 'A checked census file with each row’s problems (optionally under an import mode)',
    permission: 'gmc.view',
    query: GhiImportPreviewQuerySchema,
    response: GhiCensusImportSchema,
  },
  {
    method: 'get',
    path: `${base}/census/imports/{importId}/error-report`,
    summary: 'The census file’s rows with issues as an Excel error report',
    permission: 'gmc.view',
    query: GhiImportPreviewQuerySchema,
    file: true,
  },
  {
    method: 'put',
    path: `${base}/census/imports/{importId}/rows/{row}`,
    summary: 'Correct a row of a checked file',
    permission: 'gmc.edit',
    body: CorrectGhiImportRowRequestSchema,
    response: GhiCensusImportSchema,
  },
  {
    method: 'post',
    path: `${base}/census/imports/{importId}/commit`,
    summary: 'Import the checked file by the policy chosen (one transaction)',
    permission: 'gmc.edit',
    body: CommitGhiImportRequestSchema,
    response: GhiCommitResultSchema,
  },
  {
    method: 'post',
    path: `${base}/census/imports/{importId}/discard`,
    summary: 'Set a checked file aside',
    permission: 'gmc.edit',
    response: GhiCensusImportSchema,
  },
  {
    method: 'get',
    path: `${base}/files`,
    summary: 'Files kept on the case',
    permission: 'gmc.view',
    response: GhiFileListResponseSchema,
  },
  {
    method: 'post',
    path: `${base}/files`,
    summary: 'Upload a quote, client decision, payment proof or policy copy',
    permission: 'gmc.edit',
    query: GhiFileUploadQuerySchema,
    response: GhiFileSchema,
    status: 201,
    upload: 'application/pdf',
  },
  {
    method: 'get',
    path: `${base}/files/{fileId}`,
    summary: 'Download a file of the case',
    permission: 'gmc.view',
    file: true,
  },
  {
    method: 'get',
    path: `${base}/company-details/template`,
    summary: 'Download the company details workbook, filled with the case’s values',
    permission: 'gmc.view',
    file: true,
  },
  {
    method: 'get',
    path: `${base}/claims/template`,
    summary: 'Download the previous years workbook, filled with the case’s premium and claims',
    permission: 'gmc.view',
    file: true,
  },
  {
    method: 'post',
    path: `${base}/claims/import`,
    summary:
      'Read the previous years’ premium and claims from the workbook (for the Data Sheet form)',
    permission: 'gmc.edit',
    response: ClaimsImportSchema,
    upload: XLSX_CONTENT_TYPE,
  },
  {
    method: 'post',
    path: `${base}/company-details`,
    summary:
      'Read the company details from the workbook (for the Data Sheet form) and keep the workbook',
    permission: 'gmc.edit',
    query: CompanyDetailsImportQuerySchema,
    response: CompanyDetailsImportSchema,
    upload: XLSX_CONTENT_TYPE,
  },
] as const) {
  documentGhiRoute(item);
}

/** Documents one GHI route in the OpenAPI document. */
export function documentGhiRoute(item: {
  method: 'get' | 'post' | 'put' | 'delete';
  path: string;
  summary: string;
  permission: string;
  query?: z.ZodType;
  body?: z.ZodType;
  response?: z.ZodType;
  status?: number;
  file?: boolean;
  upload?: string;
}) {
  const ok = item.status ?? 200;
  documentRoute({
    method: item.method,
    path: item.path,
    tags,
    summary: item.summary,
    description: `Needs ${item.permission}.`,
    request: {
      ...(item.query ? { query: item.query as z.ZodObject } : {}),
      ...(item.body ? { body: json(item.body) } : {}),
      ...(item.upload
        ? { body: { content: { [item.upload]: { schema: { type: 'string', format: 'binary' } } } } }
        : {}),
    },
    responses: {
      [ok]: item.file
        ? {
            description: 'The file',
            content: {
              'application/octet-stream': { schema: { type: 'string', format: 'binary' } },
            },
          }
        : item.response
          ? { description: 'OK', ...json(item.response) }
          : { description: 'Done' },
      ...errorResponses(400, 401, 403, 404, 409),
    },
  });
}
