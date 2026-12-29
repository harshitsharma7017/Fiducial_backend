import {
  DataSheetVersionsResponseSchema,
  CreateLiabilityCaseRequestSchema,
  ERROR_CODES,
  LiabilityCaseIdParamsSchema,
  LiabilityCaseListSchema,
  LiabilityCaseSchema,
  LiabilityDataSheetInputSchema,
  LiabilityDocumentParamsSchema,
  LiabilityDocumentQuerySchema,
  LiabilityListQuerySchema,
  LiabilityOwnersResponseSchema,
  LiabilityPlacementInputSchema,
  LiabilityProductParamsSchema,
  LiabilityQuotesInputSchema,
  LiabilityRfqInputSchema,
  LiabilityTemplateSchema,
  PDF_CONTENT_TYPE,
  XLSX_CONTENT_TYPE,
} from '../../shared/index.ts';
import { Router } from 'express';
import type { z } from 'zod';
import { conflict } from '../../lib/errors.ts';
import { documentRoute, errorResponses } from '../../lib/openapi.ts';
import { authenticate } from '../../middleware/auth.ts';
import { currentUser, requirePermission } from '../../middleware/require-permission.ts';
import { route } from '../../middleware/validate.ts';
import { withBrokerLetterhead } from '../documents/broker-letterhead.ts';
import { toPdf, toXlsx } from '../ghi/ghi-sheet.ts';
import { liabilityDocument } from './liability-documents.ts';
import {
  auditLiabilityDownload,
  createLiabilityCase,
  getLiabilityCase,
  liabilityDataSheetVersions,
  getLiabilityTemplate,
  listLiabilityCases,
  listLiabilityOwners,
  saveLiabilityDataSheet,
  saveLiabilityPlacement,
  saveLiabilityQuotes,
  saveLiabilityRfq,
} from './liability.service.ts';

/**
 * Liability cases (public, product, CGL, D&O, professional indemnity, E&O, cyber & crime): listed
 * and read with liability.view, created with liability.create, edited with liability.edit and
 * their documents downloaded with liability.export.
 */
export function createLiabilityRouter(options: {
  jwtSecret: string;
  gstRatePercent: string;
}): Router {
  const router = Router();
  router.use(authenticate(options));
  router.use(requirePermission('liability.view'));
  const actorOf = (req: Parameters<typeof currentUser>[0]) => ({
    id: currentUser(req).id,
    requestId: req.requestId,
  });

  router.get(
    '/templates/:product',
    route({ params: LiabilityProductParamsSchema }, async ({ params }, _req, res) => {
      res.json(await getLiabilityTemplate(params.product));
    }),
  );

  router.get(
    '/owners',
    requirePermission('liability.create'),
    route({}, async (_input, _req, res) => {
      res.json(await listLiabilityOwners());
    }),
  );

  router.get(
    '/cases',
    route({ query: LiabilityListQuerySchema }, async ({ query }, _req, res) => {
      res.json(await listLiabilityCases(query.product));
    }),
  );

  router.post(
    '/cases',
    requirePermission('liability.create'),
    route({ body: CreateLiabilityCaseRequestSchema }, async ({ body }, req, res) => {
      res.status(201).json(
        await createLiabilityCase(body, actorOf(req), {
          defaultGstRatePercent: options.gstRatePercent,
        }),
      );
    }),
  );

  router.get(
    '/cases/:id',
    route({ params: LiabilityCaseIdParamsSchema }, async ({ params }, _req, res) => {
      res.json(await getLiabilityCase(params.id));
    }),
  );

  router.put(
    '/cases/:id/data-sheet',
    requirePermission('liability.edit'),
    route(
      { params: LiabilityCaseIdParamsSchema, body: LiabilityDataSheetInputSchema },
      async ({ params, body }, req, res) => {
        res.json(await saveLiabilityDataSheet(params.id, body, actorOf(req)));
      },
    ),
  );

  router.put(
    '/cases/:id/quotes',
    requirePermission('liability.edit'),
    route(
      { params: LiabilityCaseIdParamsSchema, body: LiabilityQuotesInputSchema },
      async ({ params, body }, req, res) => {
        res.json(await saveLiabilityQuotes(params.id, body, actorOf(req)));
      },
    ),
  );

  router.put(
    '/cases/:id/rfq',
    requirePermission('liability.edit'),
    route(
      { params: LiabilityCaseIdParamsSchema, body: LiabilityRfqInputSchema },
      async ({ params, body }, req, res) => {
        res.json(await saveLiabilityRfq(params.id, body, actorOf(req)));
      },
    ),
  );

  router.put(
    '/cases/:id/placement',
    requirePermission('liability.edit'),
    route(
      { params: LiabilityCaseIdParamsSchema, body: LiabilityPlacementInputSchema },
      async ({ params, body }, req, res) => {
        res.json(await saveLiabilityPlacement(params.id, body, actorOf(req)));
      },
    ),
  );

  router.get(
    '/cases/:id/data-sheet/versions',
    route({ params: LiabilityCaseIdParamsSchema }, async ({ params }, _req, res) => {
      res.json(await liabilityDataSheetVersions(params.id));
    }),
  );

  router.get(
    '/cases/:id/documents/:kind',
    requirePermission('liability.export'),
    route(
      { params: LiabilityDocumentParamsSchema, query: LiabilityDocumentQuerySchema },
      async ({ params, query }, req, res) => {
        const record = await getLiabilityCase(
          params.id,
          params.kind === 'data-sheet' ? query.version : undefined,
        );
        if (params.kind === 'placement-slip' && !record.placement) {
          throw conflict(
            ERROR_CODES.CONFLICT,
            'Choose the insurer and option accepted before the placement slip.',
          );
        }
        const model = liabilityDocument(record, params.kind);
        const pdf = query.format === 'pdf';
        const data = pdf
          ? await toPdf(model, await withBrokerLetterhead({ logo: null, address: null }))
          : await toXlsx(model);
        await auditLiabilityDownload(params.id, params.kind, query.format, actorOf(req));
        res.setHeader('Content-Type', pdf ? PDF_CONTENT_TYPE : XLSX_CONTENT_TYPE);
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="${model.fileBase}.${pdf ? 'pdf' : 'xlsx'}"`,
        );
        res.send(data);
      },
    ),
  );

  return router;
}

const json = <T extends z.ZodType>(schema: T) => ({
  content: { 'application/json': { schema } },
});
const TAGS = ['Liability'];
const caseResponse = { description: 'The case', ...json(LiabilityCaseSchema) };

documentRoute({
  method: 'get',
  path: '/api/v1/liability/templates/{product}',
  tags: TAGS,
  summary: 'A liability product’s client format',
  description:
    'Needs liability.view. The proposal form, limit options, premium lines, deductibles, coverages, exclusions and subjectivities a new case starts from, with the product’s active covers from the add-on master.',
  request: { params: LiabilityProductParamsSchema },
  responses: {
    200: { description: 'The template', ...json(LiabilityTemplateSchema) },
    ...errorResponses(400, 401, 403),
  },
});

documentRoute({
  method: 'get',
  path: '/api/v1/liability/owners',
  tags: TAGS,
  summary: 'Staff a liability case can be assigned to',
  description:
    'Needs liability.create. Active users whose roles may edit liability cases, by name.',
  responses: {
    200: { description: 'The staff', ...json(LiabilityOwnersResponseSchema) },
    ...errorResponses(401, 403),
  },
});

documentRoute({
  method: 'get',
  path: '/api/v1/liability/cases',
  tags: TAGS,
  summary: 'List the liability cases',
  description: 'Needs liability.view. Optionally of one product. Most recently changed first.',
  request: { query: LiabilityListQuerySchema },
  responses: {
    200: { description: 'The cases', ...json(LiabilityCaseListSchema) },
    ...errorResponses(400, 401, 403),
  },
});

documentRoute({
  method: 'post',
  path: '/api/v1/liability/cases',
  tags: TAGS,
  summary: 'Create a liability case',
  description:
    'Needs liability.create. The date quotes are needed by and the policy period are required; the case is assigned to ownerId (staff who may edit liability cases) or its creator. Public Liability takes the risk locations ticked. The Data Sheet starts from the product’s client format. Audited.',
  request: { body: json(CreateLiabilityCaseRequestSchema) },
  responses: { 201: caseResponse, ...errorResponses(400, 401, 403) },
});

documentRoute({
  method: 'get',
  path: '/api/v1/liability/cases/{id}',
  tags: TAGS,
  summary: 'A liability case',
  description: 'Needs liability.view.',
  request: { params: LiabilityCaseIdParamsSchema },
  responses: { 200: caseResponse, ...errorResponses(401, 403, 404) },
});

documentRoute({
  method: 'put',
  path: '/api/v1/liability/cases/{id}/data-sheet',
  tags: TAGS,
  summary: 'Save the Data Sheet',
  description:
    'Needs liability.edit. Dates, limit options, premium lines, every list (with covers added on the go) and the proposal form’s answers. Once the RFQ has gone to an insurer, a change makes it the next version (dataSheetVersion), keeps the one it replaces and clears the sent dates. 409 once the policy is placed. Removing an option or line removes what insurers quoted for it. Audited.',
  request: { params: LiabilityCaseIdParamsSchema, body: json(LiabilityDataSheetInputSchema) },
  responses: { 200: caseResponse, ...errorResponses(400, 401, 403, 404, 409) },
});

documentRoute({
  method: 'put',
  path: '/api/v1/liability/cases/{id}/rfq',
  tags: TAGS,
  summary: 'Record the RFQ’s insurers',
  description:
    'Needs liability.edit. The insurers the RFQ goes to and the day it was sent to each (null: not sent yet). Sending needs the Data Sheet complete (409). Audited.',
  request: { params: LiabilityCaseIdParamsSchema, body: json(LiabilityRfqInputSchema) },
  responses: { 200: caseResponse, ...errorResponses(400, 401, 403, 404, 409) },
});

documentRoute({
  method: 'put',
  path: '/api/v1/liability/cases/{id}/quotes',
  tags: TAGS,
  summary: 'Save the insurers’ quotes',
  description:
    'Needs liability.edit. A net premium per option and premium line, the insurer’s answer to each line, the payee, the insurer recommended on the QCR and remarks. Audited.',
  request: { params: LiabilityCaseIdParamsSchema, body: json(LiabilityQuotesInputSchema) },
  responses: { 200: caseResponse, ...errorResponses(400, 401, 403, 404) },
});

documentRoute({
  method: 'put',
  path: '/api/v1/liability/cases/{id}/placement',
  tags: TAGS,
  summary: 'Record the placement',
  description:
    'Needs liability.edit. The insurer, option and premium line accepted (it must have a premium quoted), and the policy number once issued, which places the case. No client approval step. Audited.',
  request: { params: LiabilityCaseIdParamsSchema, body: json(LiabilityPlacementInputSchema) },
  responses: { 200: caseResponse, ...errorResponses(400, 401, 403, 404) },
});

documentRoute({
  method: 'get',
  path: '/api/v1/liability/cases/{id}/documents/{kind}',
  tags: TAGS,
  summary: 'Download the Data Sheet, RFQ, QCR or placement slip',
  description:
    'Needs liability.export. format=pdf (default) or xlsx; version: an earlier version of the Data Sheet. The placement slip needs the placement chosen (409). Audited.',
  request: { params: LiabilityDocumentParamsSchema, query: LiabilityDocumentQuerySchema },
  responses: { 200: { description: 'The document' }, ...errorResponses(401, 403, 404, 409) },
});

documentRoute({
  method: 'get',
  path: '/api/v1/liability/cases/{id}/data-sheet/versions',
  tags: TAGS,
  summary: 'The versions of the Data Sheet',
  description:
    'Needs liability.view. The current version, and each earlier one with when and by whom it was replaced. A Data Sheet gets its next version when it changes after the RFQ has gone to an insurer.',
  request: { params: LiabilityCaseIdParamsSchema },
  responses: {
    200: { description: 'The versions', ...json(DataSheetVersionsResponseSchema) },
    ...errorResponses(401, 403, 404),
  },
});
