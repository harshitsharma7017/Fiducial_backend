import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import type { QcrReading } from '../src/shared/index.ts';
import { AuditLogModel } from '../src/modules/audit/audit.model.ts';
import { geminiReadFailed } from '../src/modules/quotes/gemini-quote-reader.ts';
import { emptyReading, type QcrReader } from '../src/modules/qcr-import/qcr-reader.ts';
import { bearer, createTestApp, useTestDatabase } from './helpers/app.ts';
import { setUpWorld, type EbWorld } from './helpers/eb.ts';

// The QCR import: a QCR PDF uploaded, read (a stub stands in for Gemini), checked and made this
// year's renewal of its line, once; the register keeps the new proposal's number.

useTestDatabase();

let next: QcrReading | Error = emptyReading('Not read');
const reader: QcrReader = {
  external: false,
  read: () => (next instanceof Error ? Promise.reject(next) : Promise.resolve(next)),
};
const app = createTestApp({}, undefined, undefined, undefined, undefined, { qcrReader: reader });
let world: EbWorld;
let clientName: string;
let locationId: string;
const PDF = Buffer.from('%PDF-1.4 QCR test file');

const reading = (overrides: Partial<QcrReading> = {}): QcrReading => ({
  ...emptyReading('unused'),
  reader: 'GEMINI',
  manualEntryRequired: false,
  message: null,
  line: 'PROPERTY',
  qcrReference: 'QCR/2025/017',
  client: { name: clientName, gstin: null, address: '1 Main Road, Pune' },
  insurer: 'Bima General Insurance',
  policyNumber: 'P-2025-001',
  periodStart: '2025-04-01',
  periodEnd: '2026-03-31',
  sections: [
    { code: 'FIRE', sumInsured: '50000000', premium: '42000' },
    { code: 'BURGLARY', sumInsured: '10000000', premium: '3000' },
  ],
  fireLines: [{ group: 'STOCKS', sumInsured: '30000000' }],
  netPremium: '45000',
  gst: '8100',
  totalPremium: '53100',
  ...overrides,
});

const upload = (token: string, fileName = 'qcr-2025.pdf', data = PDF) =>
  request(app)
    .post(`/api/v1/qcr-imports?fileName=${fileName}`)
    .set(bearer(token))
    .set('Content-Type', 'application/pdf')
    .send(data);

/** The checked values for a renewal of the line, from the reading above. */
const checked = (line: string, overrides: Record<string, unknown> = {}) => ({
  line,
  clientId: world.clientId,
  policyStart: '2026-04-01',
  policyEnd: '2027-03-31',
  dueDate: '2026-03-15',
  locationIds: line === 'PROPERTY' ? [locationId] : [],
  existing: {
    insurer: 'Bima General Insurance',
    policyNumber: 'P-2025-001',
    product: null,
    periodStart: '2025-04-01',
    periodEnd: '2026-03-31',
    sections:
      line === 'PROPERTY'
        ? [
            { code: 'FIRE', sumInsured: '50000000', premium: '42000' },
            { code: 'BURGLARY', sumInsured: '10000000', premium: '3000' },
          ]
        : [],
    fireLines: line === 'PROPERTY' ? [{ group: 'STOCKS', sumInsured: '30000000' }] : [],
    lives: line === 'PROPERTY' ? null : 120,
    sumInsured: line === 'PROPERTY' ? null : '30000000',
    netPremium: '45000',
    gst: '8100',
    totalPremium: '53100',
  },
  ...overrides,
});

beforeAll(async () => {
  world = await setUpWorld(app);
  clientName = (
    await request(app).get(`/api/v1/clients/${world.clientId}`).set(bearer(world.admin))
  ).body.name as string;
  locationId = (
    await request(app)
      .post(`/api/v1/clients/${world.clientId}/locations`)
      .set(bearer(world.admin))
      .send({
        name: 'Plant 1',
        line1: 'Plot 1',
        line2: null,
        city: 'Mumbai',
        pincode: '400001',
        occupancyCode: null,
      })
      .expect(201)
  ).body.id as string;
});

describe('QCR import', () => {
  it('is for those who may start a renewal', async () => {
    await request(app).get('/api/v1/qcr-imports').set(bearer(world.readOnly)).expect(403);
    await upload(world.readOnly).expect(403);
  });

  it('keeps the uploaded QCR, reads it and suggests the client it names', async () => {
    next = reading();
    const created = await upload(world.manager).expect(201);
    expect(created.body).toMatchObject({
      fileName: 'qcr-2025.pdf',
      status: 'READ',
      client: { id: world.clientId, name: clientName },
      created: null,
      reading: { line: 'PROPERTY', insurer: 'Bima General Insurance' },
    });
    const list = await request(app).get('/api/v1/qcr-imports').set(bearer(world.manager));
    expect(list.body.items[0].id).toBe(created.body.id);
    const file = await request(app)
      .get(`/api/v1/qcr-imports/${created.body.id}/file`)
      .set(bearer(world.manager))
      .buffer(true)
      .expect(200);
    expect(file.headers['content-type']).toBe('application/pdf');
    expect(
      await AuditLogModel.exists({ action: 'QCR_IMPORT_READ', entityId: created.body.id }),
    ).toBeTruthy();
  });

  it('refuses a file that is not a PDF, and keeps one it could not read for typing', async () => {
    await upload(world.manager, 'notes.txt', Buffer.from('plain text')).expect(400);
    next = geminiReadFailed('MALFORMED');
    const kept = await upload(world.manager).expect(201);
    expect(kept.body.reading).toMatchObject({ manualEntryRequired: true, line: null });
    expect(kept.body.reading.message).toMatch(/could not be read/);
  });

  it('creates a Property renewal with last year’s policy as its Existing column, once', async () => {
    next = reading();
    const imported = (await upload(world.manager).expect(201)).body;
    const done = await request(app)
      .post(`/api/v1/qcr-imports/${imported.id}/create`)
      .set(bearer(world.manager))
      .send(checked('PROPERTY'))
      .expect(200);
    expect(done.body).toMatchObject({ status: 'CREATED', created: { line: 'PROPERTY' } });
    expect(done.body.created.reference).toMatch(/\d/);
    const proposal = (
      await request(app)
        .get(`/api/v1/proposals/${done.body.created.id}`)
        .set(bearer(world.manager))
        .expect(200)
    ).body;
    expect(proposal.type).toBe('EXISTING');
    expect(proposal.reference).toBe(done.body.created.reference);
    expect(proposal.existingPolicy).toMatchObject({
      source: 'QCR import (qcr-2025.pdf)',
      insurer: 'Bima General Insurance',
      policyNumber: 'P-2025-001',
      periodStart: '2025-04-01',
      totalSumInsured: '60000000',
    });
    // A second create of the same import is refused.
    await request(app)
      .post(`/api/v1/qcr-imports/${imported.id}/create`)
      .set(bearer(world.manager))
      .send(checked('PROPERTY'))
      .expect(409);
    await request(app)
      .post(`/api/v1/qcr-imports/${imported.id}/discard`)
      .set(bearer(world.manager))
      .expect(409);
  });

  it('creates a GMC renewal with the existing insurer, policy and last year’s premium', async () => {
    next = reading({ line: 'GMC', sections: [], fireLines: [], lives: 120 });
    const imported = (await upload(world.manager).expect(201)).body;
    const done = await request(app)
      .post(`/api/v1/qcr-imports/${imported.id}/create`)
      .set(bearer(world.manager))
      .send(checked('GMC'))
      .expect(200);
    const gmc = (
      await request(app)
        .get(`/api/v1/ghi/cases/${done.body.created.id}`)
        .set(bearer(world.manager))
        .expect(200)
    ).body;
    expect(gmc).toMatchObject({
      type: 'RENEWAL',
      reference: done.body.created.reference,
      existingInsurer: 'Bima General Insurance',
      existingPolicyNumber: 'P-2025-001',
    });
    expect(gmc.requirements.claims[0]).toMatchObject({
      policyYear: '2025-26',
      livesCovered: 120,
      premium: '45000',
    });
  });

  it('creates a WC renewal with its expiring policy', async () => {
    next = reading({ line: 'WC', sections: [], fireLines: [] });
    const imported = (await upload(world.manager).expect(201)).body;
    const done = await request(app)
      .post(`/api/v1/qcr-imports/${imported.id}/create`)
      .set(bearer(world.manager))
      .send(checked('WC'))
      .expect(200);
    const wc = (
      await request(app)
        .get(`/api/v1/wc/cases/${done.body.created.id}`)
        .set(bearer(world.manager))
        .expect(200)
    ).body;
    expect(wc.type).toBe('RENEWAL');
    expect(wc.expiringPolicy).toMatchObject({
      policyYear: '2025-26',
      policyNumber: 'P-2025-001',
      insurer: 'Bima General Insurance',
      persons: 120,
      sumInsured: '30000000',
      premiumInclGst: '53100',
    });
  });

  it('checks the values, and discards an import that is not wanted', async () => {
    next = reading();
    const imported = (await upload(world.manager).expect(201)).body;
    const bad = await request(app)
      .post(`/api/v1/qcr-imports/${imported.id}/create`)
      .set(bearer(world.manager))
      .send(
        checked('PROPERTY', {
          policyEnd: '2026-01-01',
          existing: { ...checked('PROPERTY').existing, sections: [], fireLines: [] },
        }),
      )
      .expect(400);
    expect(bad.body.details.map((issue: { path: string }) => issue.path)).toEqual(
      expect.arrayContaining(['policyEnd', 'existing.sections']),
    );
    const discarded = await request(app)
      .post(`/api/v1/qcr-imports/${imported.id}/discard`)
      .set(bearer(world.manager))
      .expect(200);
    expect(discarded.body.status).toBe('DISCARDED');
    await request(app)
      .post(`/api/v1/qcr-imports/${imported.id}/create`)
      .set(bearer(world.manager))
      .send(checked('PROPERTY'))
      .expect(409);
  });
});
