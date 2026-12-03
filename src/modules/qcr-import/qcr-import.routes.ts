import express, { Router, type Request } from 'express';
import { z } from 'zod';
import {
  CreateFromQcrRequestSchema,
  MAX_QCR_IMPORT_BYTES,
  QCR_IMPORT_LINE_PERMISSIONS,
  QcrImportIdParamsSchema,
  QcrImportListSchema,
  QcrImportSchema,
  QcrImportUploadQuerySchema,
} from '../../shared/index.ts';
import { documentRoute, errorResponses } from '../../lib/openapi.ts';
import { authenticate } from '../../middleware/auth.ts';
import {
  assertPermission,
  currentUser,
  requireAnyPermission,
} from '../../middleware/require-permission.ts';
import { route } from '../../middleware/validate.ts';
import { sendFile } from '../ghi/ghi.routes.ts';
import type { Actor } from '../proposals/proposals.service.ts';
import {
  createFromQcrImport,
  discardQcrImport,
  getQcrImport,
  listQcrImports,
  qcrImportFile,
  uploadQcr,
} from './qcr-import.service.ts';
import type { QcrReader } from './qcr-reader.ts';

/** Anyone who may start a renewal of some line may import a QCR; creating checks the line's own. */
const ANY_CREATE = Object.values(QCR_IMPORT_LINE_PERMISSIONS);

function actorOf(req: Request): Actor {
  const user = currentUser(req);
  return { id: user.id, roles: user.roles, requestId: req.requestId };
}

/** The file's type from its first bytes (the request's own header is not trusted). */
function sniffContentType(data: Buffer): string {
  return data.subarray(0, 4).toString('latin1') === '%PDF'
    ? 'application/pdf'
    : 'application/octet-stream';
}

/**
 * The QCR import: upload a QCR PDF to be read, the register, the file, creating the renewal from
 * the checked values and discarding an import. Every route needs a create permission of some line;
 * creating needs the chosen line's.
 */
export function createQcrImportRouter(options: {
  jwtSecret: string;
  gstRatePercent: string;
  qcrReader: QcrReader;
}): Router {
  const router = Router();
  router.use(authenticate(options));
  router.use(requireAnyPermission(ANY_CREATE));

  router.get(
    '/',
    route({}, async (_input, _req, res) => {
      res.json(await listQcrImports());
    }),
  );

  router.post(
    '/',
    express.raw({
      type: ['application/pdf', 'application/octet-stream'],
      limit: MAX_QCR_IMPORT_BYTES,
    }),
    route(
      {
        query: QcrImportUploadQuerySchema,
        body: z.instanceof(Buffer, { error: 'Upload the QCR as the request body' }),
      },
      async ({ query, body }, req, res) => {
        res
          .status(201)
          .json(
            await uploadQcr(
              { data: body, contentType: sniffContentType(body), fileName: query.fileName },
              options.qcrReader,
              actorOf(req),
            ),
          );
      },
    ),
  );

  router.get(
    '/:id',
    route({ params: QcrImportIdParamsSchema }, async ({ params }, _req, res) => {
      res.json(await getQcrImport(params.id));
    }),
  );

  router.get(
    '/:id/file',
    route({ params: QcrImportIdParamsSchema }, async ({ params }, _req, res) => {
      sendFile(res, await qcrImportFile(params.id));
    }),
  );

  router.post(
    '/:id/create',
    route(
      { params: QcrImportIdParamsSchema, body: CreateFromQcrRequestSchema },
      async ({ params, body }, req, res) => {
        assertPermission(req, QCR_IMPORT_LINE_PERMISSIONS[body.line]);
        res.json(
          await createFromQcrImport(params.id, body, actorOf(req), {
            defaultGstRatePercent: options.gstRatePercent,
          }),
        );
      },
    ),
  );

  router.post(
    '/:id/discard',
    route({ params: QcrImportIdParamsSchema }, async ({ params }, req, res) => {
      res.json(await discardQcrImport(params.id, actorOf(req)));
    }),
  );

  return router;
}

const json = <T extends z.ZodType>(schema: T) => ({
  content: { 'application/json': { schema } },
});
const TAGS = ['QCR import'];
const NEEDS = 'Needs a create permission of some line (property, gmc, gpa, gtli or wc .create).';

documentRoute({
  method: 'get',
  path: '/api/v1/qcr-imports',
  tags: TAGS,
  summary: 'The QCR import register, newest first',
  description: NEEDS,
  responses: {
    200: { description: 'The imports', ...json(QcrImportListSchema) },
    ...errorResponses(401, 403),
  },
});

documentRoute({
  method: 'post',
  path: '/api/v1/qcr-imports',
  tags: TAGS,
  summary: 'Upload a QCR PDF to be read',
  description: `${NEEDS} The PDF is the request body (at most 10 MB). It is kept, read by OCR (OCR_PROVIDER=gemini) and saved as an import to review; nothing else is created. Audited.`,
  request: { query: QcrImportUploadQuerySchema },
  responses: {
    201: { description: 'The import with what was read', ...json(QcrImportSchema) },
    ...errorResponses(400, 401, 403),
  },
});

documentRoute({
  method: 'get',
  path: '/api/v1/qcr-imports/{id}',
  tags: TAGS,
  summary: 'A QCR import',
  description: NEEDS,
  request: { params: QcrImportIdParamsSchema },
  responses: {
    200: { description: 'The import', ...json(QcrImportSchema) },
    ...errorResponses(401, 403, 404),
  },
});

documentRoute({
  method: 'get',
  path: '/api/v1/qcr-imports/{id}/file',
  tags: TAGS,
  summary: 'The uploaded QCR PDF',
  description: NEEDS,
  request: { params: QcrImportIdParamsSchema },
  responses: {
    200: { description: 'The PDF', content: { 'application/pdf': { schema: z.string() } } },
    ...errorResponses(401, 403, 404),
  },
});

documentRoute({
  method: 'post',
  path: '/api/v1/qcr-imports/{id}/create',
  tags: TAGS,
  summary: 'Create this year’s renewal from the checked values',
  description:
    'Needs the chosen line’s create permission. Creates a Property renewal (last year’s policy as its Existing column), a GMC, GPA or GTLI renewal case (existing insurer and policy, last year’s premium) or a WC renewal (expiring policy); once per import. Audited.',
  request: { params: QcrImportIdParamsSchema, body: json(CreateFromQcrRequestSchema) },
  responses: {
    200: { description: 'The import with the renewal created', ...json(QcrImportSchema) },
    ...errorResponses(400, 401, 403, 404, 409),
  },
});

documentRoute({
  method: 'post',
  path: '/api/v1/qcr-imports/{id}/discard',
  tags: TAGS,
  summary: 'Discard an import still to review',
  description: `${NEEDS} Audited.`,
  request: { params: QcrImportIdParamsSchema },
  responses: {
    200: { description: 'The import', ...json(QcrImportSchema) },
    ...errorResponses(401, 403, 404, 409),
  },
});
