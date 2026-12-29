import type { LiabilityCase, LiabilityTemplate } from '../src/shared/index.ts';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { AuditLogModel } from '../src/modules/audit/audit.model.ts';
import { bearer, createTestApp, useTestDatabase } from './helpers/app.ts';
import { binary, readWorkbook, setUpWorld, type EbWorld } from './helpers/eb.ts';

useTestDatabase();
const app = createTestApp();
let world: EbWorld;
let record: LiabilityCase;
const c = (rest = '') => `/api/v1/liability/cases/${record.id}${rest}`;
const dates = { dueDate: '2027-01-10', policyStart: '2027-02-01', policyEnd: '2028-01-31' };

/** The Data Sheet input as the case stands, with changes. */
const sheetOf = (current: LiabilityCase, overrides: Record<string, unknown> = {}) => ({
  dueDate: current.dueDate,
  policyStart: current.policyStart,
  policyEnd: current.policyEnd,
  natureOfBusiness: current.natureOfBusiness,
  website: current.website,
  riskLocations: current.riskLocations,
  options: current.options,
  variants: current.variants,
  deductibles: current.deductibles,
  coverages: current.coverages,
  exclusions: current.exclusions,
  subjectivities: current.subjectivities,
  lifts: current.lifts,
  existing: current.existing,
  answers: current.answers,
  ...overrides,
});

/** Every sheet's rows as text, merged cells once. */
const texts = async (kind: string) => {
  const response = await binary(
    request(app)
      .get(c(`/documents/${kind}?format=xlsx`))
      .set(bearer(world.manager)),
  ).expect(200);
  const workbook = await readWorkbook(response.body as Buffer);
  return workbook.worksheets.map((sheet) => {
    const rows: string[][] = [];
    sheet.eachRow((row) => {
      const cells: string[] = [];
      row.eachCell((cell) => {
        if (cell.isMerged && cell.master !== cell) return;
        cells.push(cell.text.trim());
      });
      rows.push(cells);
    });
    return { name: sheet.name, rows };
  });
};
const flat = (sheets: { rows: string[][] }[]) =>
  sheets.flatMap((sheet) => sheet.rows.map((row) => row.join(' | '))).join('\n');

beforeAll(async () => {
  world = await setUpWorld(app);
});

describe('liability cases', () => {
  it('serves each product’s client format with its add-on master covers', async () => {
    const template = (
      await request(app)
        .get('/api/v1/liability/templates/CGL')
        .set(bearer(world.readOnly))
        .expect(200)
    ).body as LiabilityTemplate;
    expect(template.options).toHaveLength(3);
    expect(template.variants).toHaveLength(2);
    expect(template.questionnaire.map((form) => form.key)).toEqual(['datasheet-1', 'datasheet-2']);
    expect(Array.isArray(template.masterAddons)).toBe(true);
    const cyber = (
      await request(app)
        .get('/api/v1/liability/templates/CYBER')
        .set(bearer(world.readOnly))
        .expect(200)
    ).body as LiabilityTemplate;
    expect(new Set(cyber.coverages.map((row) => row.group))).toContain('Crime Insurance');
    await request(app)
      .get('/api/v1/liability/templates/MOTOR')
      .set(bearer(world.readOnly))
      .expect(400);
  });

  it('needs the due date and policy period to create a case', async () => {
    await request(app)
      .post('/api/v1/liability/cases')
      .set(bearer(world.readOnly))
      .send({ product: 'CGL', clientId: world.clientId, type: 'NEW', ...dates })
      .expect(403);
    await request(app)
      .post('/api/v1/liability/cases')
      .set(bearer(world.manager))
      .send({ product: 'CGL', clientId: world.clientId, type: 'NEW' })
      .expect(400);
    await request(app)
      .post('/api/v1/liability/cases')
      .set(bearer(world.manager))
      .send({
        product: 'CGL',
        clientId: world.clientId,
        type: 'NEW',
        ...dates,
        policyEnd: '2027-01-01',
      })
      .expect(400);
    const created = await request(app)
      .post('/api/v1/liability/cases')
      .set(bearer(world.manager))
      .send({ product: 'CGL', clientId: world.clientId, type: 'NEW', ...dates })
      .expect(201);
    record = created.body as LiabilityCase;
    expect(record.reference).toMatch(/^CGL-\d{4}-0001$/);
    expect(record.natureOfBusiness).toBe('Manufacturing');
    expect(record.options).toHaveLength(3);
    expect(record.existing).toBeNull();
    expect(record.stage).toBe('DATA_SHEET');
    expect(record.missing).toEqual(['Enter the limit of liability for an option']);
  });

  it('saves the Data Sheet with covers added on the go and the proposal form’s answers', async () => {
    const template = (
      await request(app)
        .get('/api/v1/liability/templates/CGL')
        .set(bearer(world.manager))
        .expect(200)
    ).body as LiabilityTemplate;
    const question = template.questionnaire
      .flatMap((form) => form.items)
      .find((item) => item.kind === 'question');
    const table = template.questionnaire
      .flatMap((form) => form.items)
      .find((item) => item.kind === 'table');
    if (!question || question.kind !== 'question' || !table || table.kind !== 'table') {
      throw new Error('The CGL proposal form has a question and a table');
    }
    const options = record.options.map((option, index) => ({
      ...option,
      limit: ['10000000', '20000000', '50000000'][index] ?? null,
    }));
    const coverages = [
      ...record.coverages,
      {
        id: 'c900',
        group: null,
        label: 'Contractual Liability',
        existing: null,
        proposed: 'Required',
      },
    ];
    // An answer to a question not on the form is refused.
    await request(app)
      .put(c('/data-sheet'))
      .set(bearer(world.manager))
      .send(sheetOf(record, { options, answers: { q0000000: 'Yes' } }))
      .expect(400);
    // The dates stay required.
    await request(app)
      .put(c('/data-sheet'))
      .set(bearer(world.manager))
      .send(sheetOf(record, { dueDate: null }))
      .expect(400);
    const saved = await request(app)
      .put(c('/data-sheet'))
      .set(bearer(world.manager))
      .send(
        sheetOf(record, {
          options,
          coverages,
          website: 'www.example.com',
          answers: { [question.id]: '  Steel fabrication  ', [`${table.id}:0:1`]: '12' },
        }),
      )
      .expect(200);
    record = saved.body as LiabilityCase;
    expect(record.missing).toEqual([]);
    expect(record.stage).toBe('RFQ');
    expect(record.coverages.at(-1)?.label).toBe('Contractual Liability');
    expect(record.answers).toEqual({
      [question.id]: 'Steel fabrication',
      [`${table.id}:0:1`]: '12',
    });
    const sheets = await texts('data-sheet');
    expect(sheets).toHaveLength(2);
    expect(flat(sheets)).toContain('Steel fabrication');
  });

  it('keeps the Data Sheet open once the RFQ goes out, and takes quotes from its insurers only', async () => {
    const [alpha, beta, gamma] = world.insurers as [string, string, string];
    const sent = await request(app)
      .put(c('/rfq'))
      .set(bearer(world.manager))
      .send({
        insurers: [
          { insurerId: alpha, sentOn: '2026-12-18' },
          { insurerId: beta, sentOn: '2026-12-18' },
        ],
      })
      .expect(200);
    record = sent.body as LiabilityCase;
    // Saved without a change, it stays the version the insurers were sent.
    expect(record).toMatchObject({ locked: false, dataSheetVersion: 1 });
    const same = await request(app)
      .put(c('/data-sheet'))
      .set(bearer(world.manager))
      .send(sheetOf(record))
      .expect(200);
    expect(same.body.dataSheetVersion).toBe(1);
    expect(same.body.rfqInsurers[0].sentOn).toBe('2026-12-18');
    const rfq = flat(await texts('rfq'));
    expect(rfq).toContain('Insurer Response');
    expect(rfq).toContain('Contractual Liability');
    expect(rfq).toContain('Ref Policy No: Fresh');

    const premiumsOf = (base: number) =>
      record.options.flatMap((option, index) =>
        record.variants.map((variant, line) => ({
          optionId: option.id,
          variantId: variant.id,
          netPremium: String(base + index * 10000 + line * 1000),
        })),
      );
    await request(app)
      .put(c('/quotes'))
      .set(bearer(world.manager))
      .send({
        quotes: [{ insurerId: gamma, paymentInFavourOf: null, premiums: [], responses: {} }],
        recommendedInsurerId: null,
        remarks: null,
      })
      .expect(400);
    // A premium line not on the case is refused.
    await request(app)
      .put(c('/quotes'))
      .set(bearer(world.manager))
      .send({
        quotes: [
          {
            insurerId: alpha,
            paymentInFavourOf: null,
            premiums: [{ optionId: 'o1', variantId: null, netPremium: '1000' }],
            responses: {},
          },
        ],
        recommendedInsurerId: null,
        remarks: null,
      })
      .expect(400);
    const quoted = await request(app)
      .put(c('/quotes'))
      .set(bearer(world.manager))
      .send({
        quotes: [
          {
            insurerId: alpha,
            paymentInFavourOf: 'Alpha General Insurance',
            premiums: premiumsOf(50000),
            responses: { c900: 'Covered up to 50% of LOL' },
          },
          {
            insurerId: beta,
            paymentInFavourOf: 'Beta Insurance',
            premiums: premiumsOf(40000),
            responses: { c900: 'Covered' },
          },
        ],
        recommendedInsurerId: beta,
        remarks: 'Beta is lowest on every option',
      })
      .expect(200);
    record = quoted.body as LiabilityCase;
    expect(record.stage).toBe('QCR');
    const qcr = flat(await texts('qcr'));
    expect(qcr).toContain('Covered up to 50% of LOL');
    expect(qcr).toContain('Recommendation:');
    expect(qcr).toContain('Beta is lowest on every option');
  });

  it('places the recommended insurer directly, without a client approval step', async () => {
    const beta = world.insurers[1]!;
    await binary(
      request(app).get(c('/documents/placement-slip?format=xlsx')).set(bearer(world.manager)),
    ).expect(409);
    const option = record.options[1]!;
    const variant = record.variants[0]!;
    // Only a quoted line can be placed.
    await request(app)
      .put(c('/placement'))
      .set(bearer(world.manager))
      .send({
        insurerId: world.insurers[2],
        optionId: option.id,
        variantId: variant.id,
        policyNumber: null,
        policyStart: null,
        policyEnd: null,
      })
      .expect(400);
    const chosen = await request(app)
      .put(c('/placement'))
      .set(bearer(world.manager))
      .send({
        insurerId: beta,
        optionId: option.id,
        variantId: variant.id,
        policyNumber: null,
        policyStart: null,
        policyEnd: null,
      })
      .expect(200);
    expect(chosen.body.stage).toBe('PLACEMENT_SLIP');
    expect(chosen.body.placement.premium).toEqual({
      netPremium: '50000.00',
      gst: '9000.00',
      totalPremium: '59000.00',
    });
    const placed = await request(app)
      .put(c('/placement'))
      .set(bearer(world.manager))
      .send({
        insurerId: beta,
        optionId: option.id,
        variantId: variant.id,
        policyNumber: 'CGL/2027/0042',
        ...{ policyStart: dates.policyStart, policyEnd: dates.policyEnd },
      })
      .expect(200);
    record = placed.body as LiabilityCase;
    expect(record.stage).toBe('PLACED');
    const slip = flat(await texts('placement-slip'));
    expect(slip).toContain('CGL/2027/0042');
    expect(slip).toContain('Beta Insurance');
    await binary(
      request(app).get(c('/documents/qcr?format=pdf')).set(bearer(world.manager)),
    ).expect(200);
    const actions = (await AuditLogModel.find({ entityId: record.id }).lean()).map(
      (entry) => entry.action,
    );
    expect(actions).toEqual(
      expect.arrayContaining([
        'LIABILITY_CASE_CREATED',
        'LIABILITY_CASE_UPDATED',
        'LIABILITY_RFQ_SENT',
        'LIABILITY_QUOTES_SAVED',
        'LIABILITY_PLACEMENT_SAVED',
        'LIABILITY_DOCUMENT_DOWNLOADED',
      ]),
    );
  });

  it('asks Public Liability for its risk locations and lists cases by product', async () => {
    const created = await request(app)
      .post('/api/v1/liability/cases')
      .set(bearer(world.manager))
      .send({ product: 'PUBLIC', clientId: world.clientId, type: 'RENEWAL', ...dates })
      .expect(201);
    const pub = created.body as LiabilityCase;
    expect(pub.reference).toMatch(/^PUB-\d{4}-0001$/);
    expect(pub.missing).toEqual([
      'Enter the limit of liability for an option',
      'Add at least one risk location',
      'Enter the expiring policy’s insurer',
    ]);
    // The RFQ cannot go out with the Data Sheet incomplete.
    await request(app)
      .put(`/api/v1/liability/cases/${pub.id}/rfq`)
      .set(bearer(world.manager))
      .send({ insurers: [{ insurerId: world.insurers[0], sentOn: '2026-12-18' }] })
      .expect(409);
    const list = await request(app)
      .get('/api/v1/liability/cases?product=PUBLIC')
      .set(bearer(world.readOnly))
      .expect(200);
    expect(list.body.items.map((item: { id: string }) => item.id)).toEqual([pub.id]);
    const all = await request(app)
      .get('/api/v1/liability/cases')
      .set(bearer(world.readOnly))
      .expect(200);
    expect(all.body.items).toHaveLength(2);
    const sheet = flat(
      await (async () => {
        const response = await binary(
          request(app)
            .get(`/api/v1/liability/cases/${pub.id}/documents/data-sheet?format=xlsx`)
            .set(bearer(world.manager)),
        ).expect(200);
        const workbook = await readWorkbook(response.body as Buffer);
        return workbook.worksheets.map((ws) => {
          const rows: string[][] = [];
          ws.eachRow((row) => rows.push(row.values ? (row.values as unknown[]).map(String) : []));
          return { rows };
        });
      })(),
    );
    expect(sheet).toContain('Addon coverages');
    expect(sheet).toContain('Ref Policy No: Renewal');
  });

  it('assigns the case to staff who can edit liability, and takes the risk locations ticked', async () => {
    await request(app).get('/api/v1/liability/owners').set(bearer(world.readOnly)).expect(403);
    const owners = await request(app)
      .get('/api/v1/liability/owners')
      .set(bearer(world.manager))
      .expect(200);
    const owner = (owners.body.items as { id: string; name: string }[]).at(-1)!;
    await request(app)
      .post('/api/v1/liability/cases')
      .set(bearer(world.manager))
      .send({
        product: 'PUBLIC',
        clientId: world.clientId,
        type: 'NEW',
        ...dates,
        ownerId: '0'.repeat(24),
      })
      .expect(400);
    const created = await request(app)
      .post('/api/v1/liability/cases')
      .set(bearer(world.manager))
      .send({
        product: 'PUBLIC',
        clientId: world.clientId,
        type: 'NEW',
        ...dates,
        ownerId: owner.id,
        riskLocations: ['Plant 1, 1 Main Road, Pune 411001', 'Warehouse, Chakan'],
      })
      .expect(201);
    expect(created.body.owner).toEqual({ id: owner.id, name: owner.name });
    expect(created.body.riskLocations).toEqual([
      'Plant 1, 1 Main Road, Pune 411001',
      'Warehouse, Chakan',
    ]);
    // Only Public Liability's Data Sheet has risk locations.
    const cgl = await request(app)
      .post('/api/v1/liability/cases')
      .set(bearer(world.manager))
      .send({
        product: 'CGL',
        clientId: world.clientId,
        type: 'NEW',
        ...dates,
        riskLocations: ['Plant 1'],
      })
      .expect(201);
    expect(cgl.body.riskLocations).toEqual([]);
  });

  it.each(['PRODUCT', 'DNO', 'PI', 'ENO', 'CYBER'] as const)(
    'draws the %s Data Sheet and RFQ as PDF and Excel',
    async (product) => {
      const created = await request(app)
        .post('/api/v1/liability/cases')
        .set(bearer(world.manager))
        .send({ product, clientId: world.clientId, type: 'ROLLOVER', ...dates })
        .expect(201);
      const id = (created.body as LiabilityCase).id;
      for (const kind of ['data-sheet', 'rfq']) {
        for (const format of ['pdf', 'xlsx']) {
          const response = await binary(
            request(app)
              .get(`/api/v1/liability/cases/${id}/documents/${kind}?format=${format}`)
              .set(bearer(world.manager)),
          ).expect(200);
          expect((response.body as Buffer).length).toBeGreaterThan(1000);
        }
      }
    },
  );
});
