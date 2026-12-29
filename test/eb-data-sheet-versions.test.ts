import {
  DataSheetVersionsResponseSchema,
  emptyGhiQuoteTerms,
  emptyGhiRequirements,
} from '../src/shared/index.ts';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { AgeBandSetModel } from '../src/modules/age-bands/age-band-set.model.ts';
import { FamilyPlanModel } from '../src/modules/family-plans/family-plan.model.ts';
import { ensureDefaultAgeBandSets } from '../src/modules/age-bands/age-bands.service.ts';
import { DataSheetVersionModel } from '../src/modules/data-sheet-versions/data-sheet-versions.ts';
import { bearer, createTestApp, useTestDatabase } from './helpers/app.ts';
import {
  binary,
  createEbCase,
  ebPath,
  gpaSheet,
  gpaTerms,
  gtliSheet,
  readWorkbook,
  setUpWorld,
  uploadCaseFile,
  type EbWorld,
} from './helpers/eb.ts';
import { FakeTransport } from './helpers/mail.ts';

// Employee Benefits Data Sheet versions (client review, 28 Dec 2026): a change to what the
// insurers were asked, after the RFQ has gone out, makes the next version. The earlier one stays
// to download, the RFQ goes out again, and a QCR made on the earlier version is void.

useTestDatabase();
const app = createTestApp({}, undefined, new FakeTransport());
let world: EbWorld;
beforeAll(async () => {
  world = await setUpWorld(app);
  await ensureDefaultAgeBandSets();
});

const LINES = [
  {
    product: 'GPA' as const,
    base: (id: string) => ebPath('GPA', id),
    sheet: (employees: number) =>
      gpaSheet({ employeeCount: employees, dependantBasis: { kind: 'EMPLOYEE_SUM_INSURED' } }),
    terms: gpaTerms,
    quoteExtras: { statedRate: null },
    placed: async (base: string, qcr: { id: string; fingerprint: string }) => {
      const proof = await uploadCaseFile(app, world.manager, base, 'CLIENT_DECISION');
      return request(app)
        .post(`${base}/qcrs/${qcr.id}/client-decision`)
        .set(bearer(world.manager))
        .send({
          decision: 'ACCEPTED',
          insurerId: world.insurers[0],
          option: 1,
          decidedOn: '2026-10-01',
          confirmedBy: 'Ravi HR',
          note: null,
          fileIds: [proof],
          fingerprint: qcr.fingerprint,
        });
    },
  },
  {
    product: 'GMC' as const,
    base: (id: string) => `/api/v1/ghi/cases/${id}`,
    sheet: (employees: number) => ({
      ...emptyGhiRequirements(),
      employeeCount: employees,
      coverageType: 'FLOATER',
      sumInsuredOptions: ['500000'],
      roomRent: { kind: 'NO_LIMIT', normal: null, icu: null },
    }),
    terms: emptyGhiQuoteTerms,
    quoteExtras: {},
    placed: async (base: string) =>
      request(app).post(`${base}/final-qcr`).set(bearer(world.manager)).send({
        basePremium: '1000',
        optionPremiums: [],
        terms: emptyGhiQuoteTerms(),
        otherTerms: null,
        note: null,
        attachmentIds: [],
      }),
  },
];

describe.each(LINES)('$product Data Sheet versions', (line) => {
  let base: string;
  const send = async (
    method: 'get' | 'put' | 'post',
    token: string,
    path: string,
    body: object | undefined,
    status: number,
  ) => {
    const response = await request(app)[method](`${base}${path}`).set(bearer(token)).send(body);
    expect(response.status, `${method} ${path}: ${JSON.stringify(response.body)}`).toBe(status);
    return response.body;
  };
  const as = (token: string) => ({
    get: (path: string, status = 200) => send('get', token, path, undefined, status),
    put: (path: string, body: object, status = 200) => send('put', token, path, body, status),
    post: (path: string, body: object = {}, status = 200) =>
      send('post', token, path, body, status),
  });
  const member = (employeeId: string) => ({
    employeeId,
    name: `Employee ${employeeId}`,
    gender: 'MALE',
    dateOfBirth: '1990-01-01',
    relationship: 'SELF',
    dateOfJoining: '',
    sumInsured: '500000',
  });
  const issueRfq = async () => {
    await as(world.manager).post('/rfq/generate', {}, 201);
    await as(world.manager).post('/rfq/submit');
    await as(world.approver).post('/rfq/decision', { decision: 'APPROVED', comment: null });
    return as(world.exec).post('/rfq/sent', {
      insurerIds: world.insurers.slice(0, 2),
      dueDate: '2026-11-20',
    });
  };
  const approveQcr = async () => {
    const quotes = (await as(world.manager).get('/quotes')).items as { id: string }[];
    const qcr = await as(world.manager).post(
      '/qcrs',
      {
        ...(line.product === 'GMC' ? { quoteIds: quotes.map((quote) => quote.id) } : {}),
        recommendedInsurerId: world.insurers[0],
        remarks: null,
      },
      201,
    );
    const submitted = await as(world.manager).post(`/qcrs/${qcr.id as string}/submit`);
    return as(world.approver).post(`/qcrs/${qcr.id as string}/decision`, {
      decision: 'APPROVED',
      comment: null,
      ...(line.product === 'GMC' ? {} : { fingerprint: submitted.fingerprint }),
    });
  };
  const sheetTexts = async (version?: number) => {
    const file = await binary(
      request(app)
        .get(`${base}/documents/data-sheet?format=xlsx${version ? `&version=${version}` : ''}`)
        .set(bearer(world.exec)),
    ).expect(200);
    const workbook = await readWorkbook(file.body as Buffer);
    const texts: string[] = [];
    workbook.worksheets[0]!.eachRow((row) => row.eachCell((cell) => texts.push(cell.text)));
    return { texts, name: file.headers['content-disposition'] as string, workbook };
  };
  const choosePlan = async (code: string) => {
    const plan = (await FamilyPlanModel.findOne({ product: line.product, code }).lean())!;
    await as(world.manager).put('/plan', { planId: plan._id.toHexString() });
  };
  let approved: { id: string; fingerprint: string; rows: unknown };

  beforeAll(async () => {
    const created = await createEbCase(app, world.manager, line.product, world.clientId);
    base = line.base(created.id);
    await as(world.manager).put('/requirements', line.sheet(41));
    // GMC takes who is covered from its Data Sheet; GPA checks its census against a plan.
    if (line.product === 'GPA') await choosePlan('1+3');
    await as(world.manager).post('/members', member('E1'), 201);
    await as(world.manager).put('/insurers', { insurerIds: world.insurers });
    await issueRfq();
    const fileId = await uploadCaseFile(app, world.manager, base, 'QUOTE');
    await as(world.manager).post(
      '/quotes',
      {
        insurerId: world.insurers[0],
        basePremium: '1000',
        terms: line.terms(),
        otherTerms: null,
        validUntil: line.product === 'GMC' ? '' : null,
        reason: null,
        attachmentIds: [fileId],
        finalize: true,
        ...line.quoteExtras,
      },
      201,
    );
    await as(world.manager).post(`/insurers/${world.insurers[1]}/decline`, { reason: 'Full up' });
    approved = await approveQcr();
  });

  it('starts version 2 when the Data Sheet changes, and goes back for its RFQ', async () => {
    expect(approved).toMatchObject({ status: 'APPROVED', dataSheetVersion: 1, outOfDate: false });
    const revised = await as(world.manager).put('/requirements', line.sheet(77));
    expect(revised).toMatchObject({
      dataSheetVersion: 2,
      issued: false,
      locked: false,
      stage: 'DATA_SHEET',
    });
    expect(
      revised.insurers.map((item: { status: string; sentAt: string | null }) => [
        item.status,
        item.sentAt,
      ]),
    ).toEqual([
      ['NOT_SENT', null],
      ['DECLINED', null],
      ['NOT_SENT', null],
    ]);
    expect(revised.activity.map((item: { message: string }) => item.message)).toContain(
      'Data Sheet revised: version 2. The RFQ is to be generated and sent again',
    );
    const versions = DataSheetVersionsResponseSchema.parse(
      await as(world.readOnly).get('/data-sheet/versions'),
    );
    expect(versions).toMatchObject({ current: 2, items: [{ version: 1 }] });
    // More changes before the RFQ goes out again belong to version 2.
    await as(world.manager).post('/members', member('E2'), 201);
    expect((await as(world.manager).get('')).dataSheetVersion).toBe(2);
  });

  it('downloads each version as it was, with its census counts and no member', async () => {
    const first = await sheetTexts(1);
    const second = await sheetTexts();
    expect(first.name).toContain('-v1.xlsx');
    expect(second.name).toContain('-v2.xlsx');
    expect(first.texts.join('|')).toContain('41');
    expect(first.texts.join('|')).not.toContain('77');
    expect(second.texts.join('|')).toContain('77');
    expect(second.workbook.worksheets.map((sheet) => sheet.name)).toEqual([
      line.product === 'GMC' ? 'GHI Data Sheet' : 'GPA Data Sheet',
      'Census Summary',
      'Claims History',
    ]);
    const pdf = await binary(
      request(app).get(`${base}/documents/data-sheet?version=1`).set(bearer(world.exec)),
    ).expect(200);
    expect((pdf.body as Buffer).subarray(0, 5).toString()).toBe('%PDF-');
    await as(world.exec).get('/documents/data-sheet?version=9', 404);
    const kept = await DataSheetVersionModel.findOne({ line: 'EB', version: 1 }).lean();
    expect(kept?.sheet.censusSummary).toMatchObject({ lives: 1 });
    expect(JSON.stringify(kept)).not.toContain('Employee E1');
  });

  it('voids the QCR approved on version 1, and does not send version 1’s RFQ again', async () => {
    const qcr = (await as(world.manager).get('/qcrs')).items[0];
    expect(qcr).toMatchObject({ outOfDate: true, dataSheetVersion: 1, rows: approved.rows });
    expect((await line.placed(base, approved)).status).toBe(409);
    const resend = await as(world.exec).post(
      '/rfq/sent',
      { insurerIds: [world.insurers[0]], dueDate: '2026-11-20' },
      409,
    );
    expect(resend.code).toBe('RFQ_NOT_APPROVED');
    // No new QCR before the revised RFQ exists.
    const quotes = (await as(world.manager).get('/quotes')).items as { id: string }[];
    const early = await as(world.manager).post(
      '/qcrs',
      {
        ...(line.product === 'GMC' ? { quoteIds: quotes.map((quote) => quote.id) } : {}),
        recommendedInsurerId: world.insurers[0],
        remarks: null,
      },
      409,
    );
    expect(early.message).toMatch(/Generate its RFQ first/);
  });

  it('goes on with the revised RFQ and a new QCR, and locks once the terms are agreed', async () => {
    const sent = await issueRfq();
    expect(sent).toMatchObject({ issued: true, dataSheetVersion: 2, stage: 'RFQ' });
    const rfq = await as(world.manager).get('/rfq');
    expect(rfq.versions.map((item: { version: number }) => item.version)).toEqual([2, 1]);
    // The quote recorded on version 1 stands unless the insurer revises it.
    const next = await approveQcr();
    expect(next).toMatchObject({ version: 2, dataSheetVersion: 2, outOfDate: false });
    const agreed = await line.placed(base, next);
    expect(agreed.status, JSON.stringify(agreed.body)).toBeLessThan(300);
    expect(await as(world.manager).get('')).toMatchObject({ locked: true, stage: 'PAYMENT' });
    const locked = await as(world.manager).put('/requirements', line.sheet(5), 409);
    expect(locked.code).toBe('GHI_LOCKED');
    await as(world.manager).post('/members', member('E3'), 409);
  });

  it('starts a version for a change to the census, plan, age bands or policy period too', async () => {
    const created = await createEbCase(app, world.manager, line.product, world.clientId);
    base = line.base(created.id);
    await as(world.manager).put('/requirements', line.sheet(3));
    if (line.product === 'GPA') await choosePlan('1+3');
    await as(world.manager).post('/members', member('E1'), 201);
    await as(world.manager).put('/insurers', { insurerIds: world.insurers });
    const current = async () => {
      const { dataSheetVersion, issued } = await as(world.manager).get('');
      return { dataSheetVersion, issued };
    };
    await issueRfq();
    const [self] = (await as(world.manager).get('/members')).items as { id: string }[];
    const memberPath = `/members/${self!.id}`;
    // Saved unchanged, the census stays as sent.
    await as(world.manager).put(memberPath, member('E1'));
    expect(await current()).toEqual({ dataSheetVersion: 1, issued: true });
    await as(world.manager).put(memberPath, { ...member('E1'), dateOfJoining: '2020-04-01' });
    expect(await current()).toEqual({ dataSheetVersion: 2, issued: false });

    await choosePlan('1+3');
    await issueRfq();
    await choosePlan('1+3');
    expect(await current()).toEqual({ dataSheetVersion: 2, issued: true });
    await choosePlan('SELF');
    expect(await current()).toEqual({ dataSheetVersion: 3, issued: false });

    await issueRfq();
    const before = await as(world.manager).get('');
    const details = {
      ownerId: before.owner.id,
      policyStart: before.policyStart,
      policyEnd: before.policyEnd,
      dueDate: '2026-11-29',
      existingInsurer: null,
      existingPolicyNumber: null,
    };
    // A new due date is not what the insurers quote on.
    await as(world.manager).put('', details);
    expect(await current()).toEqual({ dataSheetVersion: 3, issued: true });
    await as(world.manager).put('', { ...details, policyEnd: '2027-12-31' });
    expect(await current()).toEqual({ dataSheetVersion: 4, issued: false });
    const versions = await as(world.readOnly).get('/data-sheet/versions');
    expect(versions.items.map((item: { version: number }) => item.version)).toEqual([3, 2, 1]);

    await issueRfq();
    const bands = (await AgeBandSetModel.findOne({ seedKey: 'CUSTOM_EXAMPLE' }).lean())!;
    const chosen = { setId: bands._id.toHexString() };
    await as(world.manager).put('/age-bands', { setId: null });
    expect(await current()).toEqual({ dataSheetVersion: 4, issued: true });
    await as(world.manager).put('/age-bands', chosen);
    expect(await current()).toEqual({ dataSheetVersion: 5, issued: false });
    await issueRfq();
    await as(world.manager).put('/age-bands', chosen);
    expect(await current()).toEqual({ dataSheetVersion: 5, issued: true });
  });
});

it('starts version 2 of a GTLI Data Sheet the same way', async () => {
  const { id } = await createEbCase(app, world.manager, 'GTLI', world.clientId);
  const at = (path: string) => ebPath('GTLI', id, path);
  const call = async (method: 'put' | 'post', token: string, path: string, body: object = {}) => {
    const response = await request(app)[method](at(path)).set(bearer(token)).send(body);
    expect(response.status, `${path}: ${JSON.stringify(response.body)}`).toBeLessThan(300);
    return response.body;
  };
  const plan = (await FamilyPlanModel.findOne({ product: 'GTLI', code: 'SELF' }).lean())!;
  await call('put', world.manager, '/requirements', gtliSheet());
  await call('put', world.manager, '/plan', { planId: plan._id.toHexString() });
  await call('post', world.manager, '/members', {
    employeeId: 'E1',
    name: 'Employee E1',
    gender: 'MALE',
    dateOfBirth: '1990-01-01',
    relationship: 'SELF',
    dateOfJoining: '',
    sumInsured: null,
    annualSalary: '600000',
  });
  await call('put', world.manager, '/insurers', { insurerIds: world.insurers });
  await call('post', world.manager, '/rfq/generate');
  await call('post', world.manager, '/rfq/submit');
  await call('post', world.approver, '/rfq/decision', { decision: 'APPROVED', comment: null });
  await call('post', world.exec, '/rfq/sent', {
    insurerIds: world.insurers.slice(0, 1),
    dueDate: '2026-11-20',
  });
  const revised = await call(
    'put',
    world.manager,
    '/requirements',
    gtliSheet({ employeeCount: 9 }),
  );
  expect(revised).toMatchObject({ dataSheetVersion: 2, issued: false, stage: 'DATA_SHEET' });
  const file = await binary(
    request(app).get(at('/documents/data-sheet?format=xlsx&version=1')).set(bearer(world.exec)),
  ).expect(200);
  const workbook = await readWorkbook(file.body as Buffer);
  expect(workbook.worksheets[0]!.name).toBe('GTLI Data Sheet');
});
