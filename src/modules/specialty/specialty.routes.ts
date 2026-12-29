import {
  DataSheetVersionsResponseSchema,
  CreateSpecialtyCaseRequestSchema,
  ERROR_CODES,
  SpecialtyCaseIdParamsSchema,
  SpecialtyCaseListSchema,
  SpecialtyCaseSchema,
  SpecialtyDataSheetInputSchema,
  SpecialtyDocumentParamsSchema,
  SpecialtyDocumentQuerySchema,
  SpecialtyListQuerySchema,
  SpecialtyOwnersResponseSchema,
  SpecialtyPlacementInputSchema,
  SpecialtyProductParamsSchema,
  SpecialtyQuotesInputSchema,
  SpecialtyRfqInputSchema,
  SpecialtyTemplateSchema,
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
import { specialtyDocument } from './specialty-documents.ts';
import {
  auditSpecialtyDownload,
  createSpecialtyCase,
  getSpecialtyCase,
  specialtyDataSheetVersions,
  getSpecialtyTemplate,
  listSpecialtyCases,
  listSpecialtyOwners,
  saveSpecialtyDataSheet,
  saveSpecialtyPlacement,
  saveSpecialtyQuotes,
  saveSpecialtyRfq,
} from './specialty.service.ts';

/**
 * Engineering, Marine and Miscellaneous cases (CAR / EAR, CPM, Marine, Custom Duty, House Holder,
 * Jeweller's Block, Event, Golfer's Indemnity): listed
 * and read with specialty.view, created with specialty.create, edited with specialty.edit and
 * their documents downloaded with specialty.export.
 */
export function createSpecialtyRouter(options: {
  jwtSecret: string;
  gstRatePercent: string;
}): Router {
  const router = Router();
  router.use(authenticate(options));
  router.use(requirePermission('specialty.view'));
  const actorOf = (req: Parameters<typeof currentUser>[0]) => ({
    id: currentUser(req).id,
    requestId: req.requestId,
  });

  router.get(
    '/templates/:product',
    route({ params: SpecialtyProductParamsSchema }, async ({ params }, _req, res) => {
      res.json(await getSpecialtyTemplate(params.product));
    }),
  );

  router.get(
    '/owners',
    requirePermission('specialty.create'),
    route({}, async (_input, _req, res) => {
      res.json(await listSpecialtyOwners());
    }),
  );

  router.get(
    '/cases',
    route({ query: SpecialtyListQuerySchema }, async ({ query }, _req, res) => {
      res.json(await listSpecialtyCases(query));
    }),
  );

  router.post(
    '/cases',
    requirePermission('specialty.create'),
    route({ body: CreateSpecialtyCaseRequestSchema }, async ({ body }, req, res) => {
      res.status(201).json(
        await createSpecialtyCase(body, actorOf(req), {
          defaultGstRatePercent: options.gstRatePercent,
        }),
      );
    }),
  );

  router.get(
    '/cases/:id',
    route({ params: SpecialtyCaseIdParamsSchema }, async ({ params }, _req, res) => {
      res.json(await getSpecialtyCase(params.id));
    }),
  );

  router.put(
    '/cases/:id/data-sheet',
    requirePermission('specialty.edit'),
    route(
      { params: SpecialtyCaseIdParamsSchema, body: SpecialtyDataSheetInputSchema },
      async ({ params, body }, req, res) => {
        res.json(await saveSpecialtyDataSheet(params.id, body, actorOf(req)));
      },
    ),
  );

  router.put(
    '/cases/:id/quotes',
    requirePermission('specialty.edit'),
    route(
      { params: SpecialtyCaseIdParamsSchema, body: SpecialtyQuotesInputSchema },
      async ({ params, body }, req, res) => {
        res.json(await saveSpecialtyQuotes(params.id, body, actorOf(req)));
      },
    ),
  );

  router.put(
    '/cases/:id/rfq',
    requirePermission('specialty.edit'),
    route(
      { params: SpecialtyCaseIdParamsSchema, body: SpecialtyRfqInputSchema },
      async ({ params, body }, req, res) => {
        res.json(await saveSpecialtyRfq(params.id, body, actorOf(req)));
      },
    ),
  );

  router.put(
    '/cases/:id/placement',
    requirePermission('specialty.edit'),
    route(
      { params: SpecialtyCaseIdParamsSchema, body: SpecialtyPlacementInputSchema },
      async ({ params, body }, req, res) => {
        res.json(await saveSpecialtyPlacement(params.id, body, actorOf(req)));
      },
    ),
  );

  router.get(
    '/cases/:id/data-sheet/versions',
    route({ params: SpecialtyCaseIdParamsSchema }, async ({ params }, _req, res) => {
      res.json(await specialtyDataSheetVersions(params.id));
    }),
  );

  router.get(
    '/cases/:id/documents/:kind',
    requirePermission('specialty.export'),
    route(
      { params: SpecialtyDocumentParamsSchema, query: SpecialtyDocumentQuerySchema },
      async ({ params, query }, req, res) => {
        const record = await getSpecialtyCase(
          params.id,
          params.kind === 'data-sheet' ? query.version : undefined,
        );
        if (params.kind === 'placement-slip' && !record.placement) {
          throw conflict(
            ERROR_CODES.CONFLICT,
            'Choose the insurer and option accepted before the placement slip.',
          );
        }
        const model = specialtyDocument(record, params.kind);
        const pdf = query.format === 'pdf';
        const data = pdf
          ? await toPdf(model, await withBrokerLetterhead({ logo: null, address: null }))
          : await toXlsx(model);
        await auditSpecialtyDownload(params.id, params.kind, query.format, actorOf(req));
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
const TAGS = ['Specialty'];
const caseResponse = { description: 'The case', ...json(SpecialtyCaseSchema) };

documentRoute({
  method: 'get',
  path: '/api/v1/specialty/templates/{product}',
  tags: TAGS,
  summary: 'A product’s client format',
  description:
    'Needs specialty.view. The schedule fields, proposal form, sum insured items, covers, excesses, warranties and clauses, premium options and notes a new case starts from, with the product’s active covers from the add-on master.',
  request: { params: SpecialtyProductParamsSchema },
  responses: {
    200: { description: 'The template', ...json(SpecialtyTemplateSchema) },
    ...errorResponses(400, 401, 403),
  },
});

documentRoute({
  method: 'get',
  path: '/api/v1/specialty/owners',
  tags: TAGS,
  summary: 'Staff a case can be assigned to',
  description: 'Needs specialty.create. Active users whose roles may edit cases, by name.',
  responses: {
    200: { description: 'The staff', ...json(SpecialtyOwnersResponseSchema) },
    ...errorResponses(401, 403),
  },
});

documentRoute({
  method: 'get',
  path: '/api/v1/specialty/cases',
  tags: TAGS,
  summary: 'List the Engineering, Marine and Miscellaneous cases',
  description:
    'Needs specialty.view. Optionally of one product or line. Most recently changed first.',
  request: { query: SpecialtyListQuerySchema },
  responses: {
    200: { description: 'The cases', ...json(SpecialtyCaseListSchema) },
    ...errorResponses(400, 401, 403),
  },
});

documentRoute({
  method: 'post',
  path: '/api/v1/specialty/cases',
  tags: TAGS,
  summary: 'Create a case',
  description:
    'Needs specialty.create. The date quotes are needed by and the policy period are required; the case is assigned to ownerId (staff who may edit cases) or its creator. Public Specialty takes the risk locations ticked. The Data Sheet starts from the product’s client format. Audited.',
  request: { body: json(CreateSpecialtyCaseRequestSchema) },
  responses: { 201: caseResponse, ...errorResponses(400, 401, 403) },
});

documentRoute({
  method: 'get',
  path: '/api/v1/specialty/cases/{id}',
  tags: TAGS,
  summary: 'A case',
  description: 'Needs specialty.view.',
  request: { params: SpecialtyCaseIdParamsSchema },
  responses: { 200: caseResponse, ...errorResponses(401, 403, 404) },
});

documentRoute({
  method: 'put',
  path: '/api/v1/specialty/cases/{id}/data-sheet',
  tags: TAGS,
  summary: 'Save the Data Sheet',
  description:
    'Needs specialty.edit. Dates, schedule fields, sums insured and their tables, every list (with lines added on the go), premium options and the proposal form’s answers. Once the RFQ has gone to an insurer, a change makes it the next version (dataSheetVersion), keeps the one it replaces and clears the sent dates. 409 once the policy is placed. Removing an option or line removes what insurers quoted for it; a Marine rate is re-priced on the new total sum insured. Audited.',
  request: { params: SpecialtyCaseIdParamsSchema, body: json(SpecialtyDataSheetInputSchema) },
  responses: { 200: caseResponse, ...errorResponses(400, 401, 403, 404, 409) },
});

documentRoute({
  method: 'put',
  path: '/api/v1/specialty/cases/{id}/rfq',
  tags: TAGS,
  summary: 'Record the RFQ’s insurers',
  description:
    'Needs specialty.edit. The insurers the RFQ goes to and the day it was sent to each (null: not sent yet). Sending needs the Data Sheet complete (409). Audited.',
  request: { params: SpecialtyCaseIdParamsSchema, body: json(SpecialtyRfqInputSchema) },
  responses: { 200: caseResponse, ...errorResponses(400, 401, 403, 404, 409) },
});

documentRoute({
  method: 'put',
  path: '/api/v1/specialty/cases/{id}/quotes',
  tags: TAGS,
  summary: 'Save the insurers’ quotes',
  description:
    'Needs specialty.edit. A net premium per option and premium line, the insurer’s answer to each line, the payee, the insurer recommended on the QCR and remarks. Audited.',
  request: { params: SpecialtyCaseIdParamsSchema, body: json(SpecialtyQuotesInputSchema) },
  responses: { 200: caseResponse, ...errorResponses(400, 401, 403, 404) },
});

documentRoute({
  method: 'put',
  path: '/api/v1/specialty/cases/{id}/placement',
  tags: TAGS,
  summary: 'Record the placement',
  description:
    'Needs specialty.edit. The insurer, option and premium line accepted (it must have a premium quoted), and the policy number once issued, which places the case. No client approval step. Audited.',
  request: { params: SpecialtyCaseIdParamsSchema, body: json(SpecialtyPlacementInputSchema) },
  responses: { 200: caseResponse, ...errorResponses(400, 401, 403, 404) },
});

documentRoute({
  method: 'get',
  path: '/api/v1/specialty/cases/{id}/documents/{kind}',
  tags: TAGS,
  summary: 'Download the Data Sheet, RFQ, QCR or placement slip',
  description:
    'Needs specialty.export. format=pdf (default) or xlsx; version: an earlier version of the Data Sheet. The placement slip needs the placement chosen (409). Audited.',
  request: { params: SpecialtyDocumentParamsSchema, query: SpecialtyDocumentQuerySchema },
  responses: { 200: { description: 'The document' }, ...errorResponses(401, 403, 404, 409) },
});

documentRoute({
  method: 'get',
  path: '/api/v1/specialty/cases/{id}/data-sheet/versions',
  tags: TAGS,
  summary: 'The versions of the Data Sheet',
  description:
    'Needs specialty.view. The current version, and each earlier one with when and by whom it was replaced. A Data Sheet gets its next version when it changes after the RFQ has gone to an insurer.',
  request: { params: SpecialtyCaseIdParamsSchema },
  responses: {
    200: { description: 'The versions', ...json(DataSheetVersionsResponseSchema) },
    ...errorResponses(401, 403, 404),
  },
});
