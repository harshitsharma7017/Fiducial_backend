import { continuesPolicy } from '../../shared/case-types.ts';
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITIES,
  ERROR_CODES,
  SPECIALTY_ADDON_LISTS,
  SPECIALTY_FEATURES,
  SPECIALTY_PRODUCT_LINES,
  SPECIALTY_PRODUCTS,
  SPECIALTY_REFERENCE_PREFIXES,
  specialtyMissing,
  specialtyPremium,
  specialtyRatePremium,
  specialtyStage,
  specialtyTableTotal,
  specialtyTotalSumInsured,
  printOptionsOf,
  type DataSheetVersionsResponse,
  type CreateSpecialtyCaseRequest,
  type SpecialtyCase,
  type SpecialtyCaseSummary,
  type SpecialtyDataSheetInput,
  type SpecialtyLine,
  type SpecialtyOwnersResponse,
  type SpecialtyPlacementInput,
  type SpecialtyPremium,
  type SpecialtyProduct,
  type SpecialtyQuotesInput,
  type SpecialtyRfqInput,
  type SpecialtyTemplate,
} from '../../shared/index.ts';
import { Types, type mongo } from 'mongoose';
import { withTransaction } from '../../lib/db.ts';
import { conflict, notFound, validationError } from '../../lib/errors.ts';
import { istDay } from '../../lib/ist-day.ts';
import { writeAudit } from '../audit/audit.service.ts';
import { catalogItems, taxRatePercentOn } from '../catalog/catalog.service.ts';
import { ClientModel } from '../clients/client.model.ts';
import type { Actor } from '../clients/clients.service.ts';
import {
  caseAtVersion,
  dataSheetVersions,
  reviseDataSheet,
} from '../data-sheet-versions/data-sheet-versions.ts';
import { InsurerModel } from '../insurers/insurer.model.ts';
import { CounterModel } from '../proposals/proposal.model.ts';
import { usersWithPermission } from '../roles/roles.service.ts';
import { UserModel } from '../users/user.model.ts';
import { addressOf } from '../wc/wc.service.ts';
import { SpecialtyCaseModel, type SpecialtyCaseDoc } from './specialty-case.model.ts';
import {
  specialtyAnswerKeysOf,
  specialtyFieldsOf,
  specialtyTemplate,
} from './specialty-templates.ts';

// Engineering, Marine and Miscellaneous cases: created for a client with the policy period and the
// date quotes are needed by (both required, as on Property), the client's format as the starting
// Data Sheet, edited, sent to insurers, quoted per premium option, compared and placed with the
// insurer recommended on the QCR. There is no client approval step.

/** CAR-2026-0001: a yearly series per product, in IST. */
async function nextReference(
  product: SpecialtyProduct,
  session: mongo.ClientSession,
): Promise<string> {
  const year = istDay(new Date()).slice(0, 4);
  const prefix = SPECIALTY_REFERENCE_PREFIXES[product];
  const counter = await CounterModel.findOneAndUpdate(
    { _id: `specialty-${prefix}-${year}` },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after', session },
  ).lean();
  return `${prefix}-${year}-${String(counter?.seq ?? 1).padStart(4, '0')}`;
}

/** A Map read with lean() is a plain object; a hydrated one is a Map. */
const recordOf = (value: Map<string, string> | Record<string, string> | null | undefined) =>
  value instanceof Map ? Object.fromEntries(value) : { ...(value ?? {}) };

/** The RFQ, at this version of the Data Sheet, has gone to an insurer. */
const isSent = (doc: Pick<SpecialtyCaseDoc, 'rfqInsurers'>) =>
  (doc.rfqInsurers ?? []).some((item) => item.sentOn !== null);

/** The policy number is recorded: the Data Sheet is then locked, as on Property. */
const isPlaced = (doc: Pick<SpecialtyCaseDoc, 'placement'>) => Boolean(doc.placement?.policyNumber);

const quotedAny = (doc: Pick<SpecialtyCaseDoc, 'quotes'>) =>
  doc.quotes.some((quote) => quote.premiums.some((premium) => premium.netPremium));

async function loadCase(id: string): Promise<SpecialtyCaseDoc> {
  const doc = await SpecialtyCaseModel.findById(id).lean<SpecialtyCaseDoc>();
  if (!doc) throw notFound('Case not found');
  return doc;
}

const itemsOf = (doc: Pick<SpecialtyCaseDoc, 'items'>) =>
  doc.items.map((row) => ({
    id: row.id,
    group: row.group ?? null,
    label: row.label,
    detail: row.detail ?? null,
    existing: row.existing ?? null,
    proposed: row.proposed ?? null,
    inTotal: row.inTotal,
  }));

const linesOf = (rows: SpecialtyCaseDoc['covers']) =>
  rows.map((row) => ({
    id: row.id,
    group: row.group ?? null,
    label: row.label,
    existing: row.existing ?? null,
    proposed: row.proposed ?? null,
  }));

const premiumsOf = (premiums: SpecialtyCaseDoc['quotes'][number]['premiums']): SpecialtyPremium[] =>
  premiums.map((premium) => ({
    optionId: premium.optionId,
    rate: premium.rate ?? null,
    netPremium: premium.netPremium ?? null,
    stampDuty: premium.stampDuty ?? null,
    installments: [...(premium.installments ?? [])],
  }));

function missingOf(doc: SpecialtyCaseDoc): string[] {
  return specialtyMissing(doc.type, specialtyFieldsOf(doc.product), {
    fields: recordOf(doc.fields),
    items: itemsOf(doc),
    existing: doc.existing ?? null,
  });
}

/** The case as the API returns it. */
export async function toSpecialtyCase(doc: SpecialtyCaseDoc): Promise<SpecialtyCase> {
  const [client, owner, insurers] = await Promise.all([
    ClientModel.findById(doc.clientId, {
      name: 1,
      gstin: 1,
      address: 1,
      natureOfBusiness: 1,
    }).lean(),
    UserModel.findById(doc.ownerId, { name: 1 }).lean(),
    InsurerModel.find(
      {
        _id: {
          $in: [
            ...doc.quotes.map((quote) => quote.insurerId),
            ...doc.rfqInsurers.map((item) => item.insurerId),
            ...(doc.placement ? [doc.placement.insurerId] : []),
          ],
        },
      },
      { company: 1, branch: 1 },
    ).lean(),
  ]);
  const insurerName = new Map(
    insurers.map((insurer) => [insurer._id.toHexString(), `${insurer.company}, ${insurer.branch}`]),
  );
  const nameOf = (id: Types.ObjectId) => insurerName.get(id.toHexString()) ?? 'Unknown insurer';
  const items = itemsOf(doc);
  const placement = doc.placement ?? null;
  const placedQuote = placement
    ? doc.quotes.find((quote) => quote.insurerId.equals(placement.insurerId))
    : undefined;
  const placedPremium = placement
    ? placedQuote?.premiums.find((premium) => premium.optionId === placement.optionId)
    : undefined;
  const missing = missingOf(doc);
  return {
    id: doc._id.toHexString(),
    reference: doc.reference,
    product: doc.product,
    type: doc.type,
    stage: specialtyStage({
      missing,
      rfqSent: isSent(doc),
      quoted: quotedAny(doc),
      recommended: doc.recommendedInsurerId !== null,
      placement,
    }),
    locked: isPlaced(doc),
    dataSheetVersion: doc.dataSheetVersion ?? 1,
    print: printOptionsOf(doc.print),
    client: {
      id: doc.clientId.toHexString(),
      name: client?.name ?? 'Unknown client',
      gstin: client?.gstin ?? null,
      address: client ? addressOf(client) : '',
      city: client?.address.city ?? '',
      natureOfBusiness: client?.natureOfBusiness || null,
    },
    gstRatePercent: doc.gstRatePercent,
    dueDate: doc.dueDate,
    policyStart: doc.policyStart,
    policyEnd: doc.policyEnd,
    fields: recordOf(doc.fields),
    items,
    covers: linesOf(doc.covers),
    excesses: linesOf(doc.excesses),
    conditions: doc.conditions.map((row) => ({
      id: row.id,
      group: row.group ?? null,
      label: row.label,
      detail: row.detail ?? null,
      existing: row.existing ?? true,
      proposed: row.proposed ?? true,
    })),
    tables: doc.tables.map((table) => ({
      id: table.id,
      title: table.title,
      columns: [...table.columns],
      rows: table.rows.map((row) => [...row]),
      valueColumn: table.valueColumn ?? null,
      itemId: table.itemId ?? null,
    })),
    options: doc.options.map((option) => ({ id: option.id, label: option.label })),
    hideRate: doc.hideRate ?? false,
    notes: [...doc.notes],
    existing: doc.existing ? { ...doc.existing } : null,
    answers: recordOf(doc.answers),
    totalSumInsured: specialtyTotalSumInsured(items),
    quotes: doc.quotes.map((quote) => ({
      insurerId: quote.insurerId.toHexString(),
      insurerName: nameOf(quote.insurerId),
      paymentInFavourOf: quote.paymentInFavourOf ?? null,
      premiums: premiumsOf(quote.premiums),
      responses: recordOf(quote.responses),
      accepted: [...(quote.accepted ?? [])],
      extraConditions: [...(quote.extraConditions ?? [])],
    })),
    recommendedInsurerId: doc.recommendedInsurerId?.toHexString() ?? null,
    remarks: doc.remarks,
    rfqInsurers: doc.rfqInsurers.map((item) => ({
      insurerId: item.insurerId.toHexString(),
      insurerName: nameOf(item.insurerId),
      sentOn: item.sentOn,
    })),
    placement: placement
      ? {
          insurerId: placement.insurerId.toHexString(),
          insurerName: nameOf(placement.insurerId),
          optionId: placement.optionId,
          optionLabel:
            doc.options.find((option) => option.id === placement.optionId)?.label ?? 'Premium',
          premium: placedPremium?.netPremium
            ? specialtyPremium(
                placedPremium.netPremium,
                doc.gstRatePercent,
                placedPremium.stampDuty ?? null,
              )
            : null,
          paymentInFavourOf: placedQuote?.paymentInFavourOf ?? null,
          policyNumber: placement.policyNumber,
          policyStart: placement.policyStart,
          policyEnd: placement.policyEnd,
          updatedAt: placement.updatedAt.toISOString(),
        }
      : null,
    missing,
    owner: { id: doc.ownerId.toHexString(), name: owner?.name ?? 'Unknown user' },
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

/** The case; with a version, as its Data Sheet stood at that version. */
export async function getSpecialtyCase(id: string, version?: number): Promise<SpecialtyCase> {
  return toSpecialtyCase(await caseAtVersion('SPECIALTY', await loadCase(id), version));
}

/** The versions of the case's Data Sheet. */
export async function specialtyDataSheetVersions(id: string): Promise<DataSheetVersionsResponse> {
  const doc = await loadCase(id);
  return dataSheetVersions('SPECIALTY', doc._id, doc.dataSheetVersion ?? 1);
}

export async function listSpecialtyCases(filter: {
  product?: SpecialtyProduct;
  line?: SpecialtyLine;
}): Promise<{ items: SpecialtyCaseSummary[] }> {
  const products: SpecialtyProduct[] | null = filter.product
    ? [filter.product]
    : filter.line
      ? SPECIALTY_PRODUCTS.filter((product) => SPECIALTY_PRODUCT_LINES[product] === filter.line)
      : null;
  const docs = await SpecialtyCaseModel.find(products ? { product: { $in: products } } : {}, {
    answers: 0,
    covers: 0,
    excesses: 0,
    conditions: 0,
    tables: 0,
  })
    .sort({ updatedAt: -1 })
    .limit(500)
    .lean<SpecialtyCaseDoc[]>();
  const clients = await ClientModel.find(
    { _id: { $in: [...new Set(docs.map((doc) => doc.clientId.toHexString()))] } },
    { name: 1 },
  ).lean();
  const clientName = new Map(clients.map((client) => [client._id.toHexString(), client.name]));
  return {
    items: docs.map((doc) => {
      const missing = missingOf(doc);
      return {
        id: doc._id.toHexString(),
        reference: doc.reference,
        product: doc.product,
        type: doc.type,
        stage: specialtyStage({
          missing,
          rfqSent: isSent(doc),
          quoted: quotedAny(doc),
          recommended: doc.recommendedInsurerId !== null,
          placement: doc.placement ?? null,
        }),
        clientName: clientName.get(doc.clientId.toHexString()) ?? 'Unknown client',
        dueDate: doc.dueDate,
        policyStart: doc.policyStart,
        policyEnd: doc.policyEnd,
        totalSumInsured: specialtyTotalSumInsured(itemsOf(doc)),
        insurers: doc.quotes.length,
        ready: missing.length === 0,
        updatedAt: doc.updatedAt.toISOString(),
      };
    }),
  };
}

/** Active staff who can be assigned a case: those who may edit these cases. */
export async function listSpecialtyOwners(): Promise<SpecialtyOwnersResponse> {
  const users = await UserModel.find(await usersWithPermission('specialty.edit'), {
    name: 1,
    email: 1,
  })
    .sort({ name: 1 })
    .lean();
  return {
    items: users.map((user) => ({
      id: user._id.toHexString(),
      name: user.name,
      email: user.email,
    })),
  };
}

/** A product's client format with its add-on master covers, for the Data Sheet's pickers. */
export async function getSpecialtyTemplate(product: SpecialtyProduct): Promise<SpecialtyTemplate> {
  const list = SPECIALTY_ADDON_LISTS[product];
  const addons = (await catalogItems('addons'))
    .filter((item) => item.list === list && item.active)
    .map((item) => item.name);
  return specialtyTemplate(product, addons);
}

/**
 * Creates a case for a client. Its Data Sheet starts from the client's format for the product:
 * the schedule's standard texts, the sum insured items, covers, excesses, warranties and clauses,
 * premium options and notes; the nature of business is the client's. A renewal or roll over
 * starts with an empty policy in force.
 */
export async function createSpecialtyCase(
  input: CreateSpecialtyCaseRequest,
  actor: Actor,
  options: { defaultGstRatePercent: string },
): Promise<SpecialtyCase> {
  const client = await ClientModel.findById(input.clientId, { natureOfBusiness: 1 }).lean();
  if (!client) {
    throw validationError([{ location: 'body', path: 'clientId', message: 'Choose a client' }]);
  }
  const now = new Date();
  const gstRatePercent = await taxRatePercentOn('GST', istDay(now), options.defaultGstRatePercent);
  const template = specialtyTemplate(input.product);
  const userId = new Types.ObjectId(actor.id);
  const ownerId = input.ownerId ? new Types.ObjectId(input.ownerId) : userId;
  if (input.ownerId) {
    const owner = await UserModel.exists({
      _id: ownerId,
      ...(await usersWithPermission('specialty.edit')),
    });
    if (!owner) {
      throw validationError([
        {
          location: 'body',
          path: 'ownerId',
          message: 'Choose active staff who can edit these cases',
        },
      ]);
    }
  }
  const fields: Record<string, string> = {};
  for (const field of template.fields) {
    if (field.default) fields[field.key] = field.default;
  }
  if (
    template.fields.some((field) => field.key === 'natureOfBusiness') &&
    client.natureOfBusiness
  ) {
    fields.natureOfBusiness = client.natureOfBusiness;
  }
  const id = await withTransaction(async (session) => {
    const reference = await nextReference(input.product, session);
    const [doc] = await SpecialtyCaseModel.create(
      [
        {
          reference,
          product: input.product,
          type: input.type,
          clientId: client._id,
          ownerId,
          gstRatePercent,
          dueDate: input.dueDate,
          policyStart: input.policyStart,
          policyEnd: input.policyEnd,
          fields,
          items: template.items,
          covers: template.covers,
          excesses: template.excesses,
          conditions: template.conditions,
          tables: template.tables,
          options: template.options,
          hideRate: false,
          notes: template.notes,
          existing: continuesPolicy(input.type)
            ? {
                policyNumber: null,
                insurer: null,
                sumInsured: null,
                premium: null,
                policyPeriod: null,
                projectCompletion: null,
                policyExtension: null,
                claims: null,
                changes: null,
              }
            : null,
          answers: {},
          rfqInsurers: [],
          quotes: [],
          recommendedInsurerId: null,
          placement: null,
          remarks: null,
          createdBy: userId,
          updatedBy: userId,
        },
      ],
      { session },
    );
    if (!doc) throw new Error('The case was not created');
    await writeAudit(
      {
        userId: actor.id,
        action: AUDIT_ACTIONS.SPECIALTY_CASE_CREATED,
        entity: AUDIT_ENTITIES.SPECIALTY_CASE,
        entityId: doc._id.toHexString(),
        after: {
          reference,
          product: input.product,
          clientId: input.clientId,
          type: input.type,
          dueDate: input.dueDate,
          policyStart: input.policyStart,
          policyEnd: input.policyEnd,
          ownerId: ownerId.toHexString(),
        },
        requestId: actor.requestId,
      },
      session,
    );
    return doc._id.toHexString();
  });
  return getSpecialtyCase(id);
}

/**
 * The premiums as stored: where the product quotes on a policy rate (Marine) and a rate is
 * given, the net premium is the total sum insured × rate / 100, worked out here.
 */
function pricedPremiums(
  product: SpecialtyProduct,
  premiums: readonly SpecialtyPremium[],
  totalSumInsured: string,
): SpecialtyPremium[] {
  const features = SPECIALTY_FEATURES[product];
  return premiums.map((premium) => ({
    optionId: premium.optionId,
    rate: features.rate ? premium.rate : null,
    netPremium:
      features.rate && premium.rate
        ? specialtyRatePremium(totalSumInsured, premium.rate)
        : premium.netPremium,
    stampDuty: features.stampDuty ? premium.stampDuty : null,
    installments: features.installments ? premium.installments : [],
  }));
}

/**
 * Saves the Data Sheet. A table's total is its item's proposed sum insured; an option removed
 * takes its quoted premiums with it, a line removed its insurers' answers; the policy in force is
 * a renewal's or roll over's only. Blank fields and answers are dropped.
 */
export async function saveSpecialtyDataSheet(
  id: string,
  input: SpecialtyDataSheetInput,
  actor: Actor,
): Promise<SpecialtyCase> {
  const before = await loadCase(id);
  if (isPlaced(before)) {
    throw conflict(
      ERROR_CODES.CONFLICT,
      'The policy is placed, so the Data Sheet can no longer be changed.',
    );
  }
  const known = specialtyAnswerKeysOf(before.product);
  const unknown = Object.keys(input.answers).find((key) => !known.has(key));
  if (unknown) {
    throw validationError([
      {
        location: 'body',
        path: `answers.${unknown}`,
        message: 'This question is not on the product’s proposal form; reload the case',
      },
    ]);
  }
  const fieldKeys = new Set(specialtyFieldsOf(before.product).map((field) => field.key));
  const strayField = Object.keys(input.fields).find((key) => !fieldKeys.has(key));
  if (strayField) {
    throw validationError([
      {
        location: 'body',
        path: `fields.${strayField}`,
        message: 'This field is not on the product’s format; reload the case',
      },
    ]);
  }
  const nonBlank = (record: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(record)
        .map(([key, value]) => [key, value.trim()] as const)
        .filter(([, value]) => value !== ''),
    );
  const answers = nonBlank(input.answers);
  const fields = nonBlank(input.fields);
  // A schedule table's total is the sum insured of the item it belongs to.
  const tableTotals = new Map(
    input.tables
      .filter((table) => table.itemId && table.valueColumn !== null && table.rows.length > 0)
      .map((table) => [table.itemId!, specialtyTableTotal(table)]),
  );
  const items = input.items.map((item) =>
    tableTotals.has(item.id) ? { ...item, proposed: tableTotals.get(item.id)! } : item,
  );
  const tables = input.tables.map((table) => ({
    ...table,
    // Rows as wide as the table's columns, blank rows dropped.
    rows: table.rows
      .map((row) => table.columns.map((_column, index) => row[index]?.trim() ?? ''))
      .filter((row) => row.some((cell) => cell !== '')),
  }));
  const total = specialtyTotalSumInsured(items);
  const options = new Set(input.options.map((option) => option.id));
  const lines = new Set([...items, ...input.covers, ...input.excesses].map((row) => row.id));
  const conditionIds = new Set(input.conditions.map((row) => row.id));
  const placementKept = before.placement && options.has(before.placement.optionId);
  const sheet = {
    ...input,
    fields,
    items,
    tables,
    answers,
    existing: continuesPolicy(before.type) ? input.existing : null,
  };
  const actorId = new Types.ObjectId(actor.id);
  const revision = reviseDataSheet(
    'SPECIALTY',
    before,
    await toSpecialtyCase(before),
    sheet,
    actorId,
  );
  await withTransaction(async (session) => {
    const saved = await SpecialtyCaseModel.updateOne(
      { _id: before._id, ...revision.guard },
      {
        $set: {
          ...sheet,
          quotes: before.quotes.map((quote) => ({
            insurerId: quote.insurerId,
            paymentInFavourOf: quote.paymentInFavourOf,
            premiums: pricedPremiums(
              before.product,
              premiumsOf(quote.premiums).filter((premium) => options.has(premium.optionId)),
              total,
            ),
            responses: Object.fromEntries(
              Object.entries(recordOf(quote.responses)).filter(([key]) => lines.has(key)),
            ),
            accepted: (quote.accepted ?? []).filter((key) => conditionIds.has(key)),
            extraConditions: quote.extraConditions ?? [],
          })),
          // The option accepted was removed: the placement is chosen again.
          ...(before.placement && !placementKept ? { placement: null } : {}),
          ...revision.set,
          updatedBy: actorId,
        },
      },
      { session },
    );
    await revision.keep(saved.matchedCount, session);
    await writeAudit(
      {
        userId: actor.id,
        action: AUDIT_ACTIONS.SPECIALTY_CASE_UPDATED,
        entity: AUDIT_ENTITIES.SPECIALTY_CASE,
        entityId: id,
        before: {
          dueDate: before.dueDate,
          policyStart: before.policyStart,
          policyEnd: before.policyEnd,
          totalSumInsured: specialtyTotalSumInsured(itemsOf(before)),
          options: before.options,
          items: before.items.length,
          covers: before.covers.length,
          excesses: before.excesses.length,
          conditions: before.conditions.length,
          answers: Object.keys(recordOf(before.answers)).length,
        },
        after: {
          dueDate: input.dueDate,
          policyStart: input.policyStart,
          policyEnd: input.policyEnd,
          totalSumInsured: total,
          options: input.options,
          items: items.length,
          covers: input.covers.length,
          excesses: input.excesses.length,
          conditions: input.conditions.length,
          answers: Object.keys(answers).length,
        },
        requestId: actor.requestId,
      },
      session,
    );
  });
  return getSpecialtyCase(id);
}

/**
 * Saves the insurers' quotes: a premium per option (net, or a policy rate for Marine, with stamp
 * duty and instalments where the product has them), the insurer's answer to each item, cover and
 * excess line, the warranties and clauses it accepts and its own extra lines, the payee, the
 * insurer recommended on the QCR and remarks. Only insurers on the RFQ quote.
 */
export async function saveSpecialtyQuotes(
  id: string,
  input: SpecialtyQuotesInput,
  actor: Actor,
): Promise<SpecialtyCase> {
  const before = await loadCase(id);
  const ids = input.quotes.map((quote) => new Types.ObjectId(quote.insurerId));
  if ((await InsurerModel.countDocuments({ _id: { $in: ids } })) !== ids.length) {
    throw validationError([
      { location: 'body', path: 'quotes', message: 'Choose insurers from the insurer master' },
    ]);
  }
  const allowed = new Set([
    ...before.rfqInsurers.map((item) => item.insurerId.toHexString()),
    ...before.quotes.map((quote) => quote.insurerId.toHexString()),
  ]);
  const options = new Set(before.options.map((option) => option.id));
  const lines = new Set(
    [...before.items, ...before.covers, ...before.excesses].map((row) => row.id),
  );
  const conditionIds = new Set(before.conditions.map((row) => row.id));
  input.quotes.forEach((quote, index) => {
    if (!allowed.has(quote.insurerId)) {
      throw validationError([
        {
          location: 'body',
          path: `quotes.${index}.insurerId`,
          message: 'Add the insurer on the Insurers and RFQ tab before its quote',
        },
      ]);
    }
    quote.premiums.forEach((premium, line) => {
      if (!options.has(premium.optionId)) {
        throw validationError([
          {
            location: 'body',
            path: `quotes.${index}.premiums.${line}`,
            message: 'This option is no longer on the case; reload it',
          },
        ]);
      }
    });
    const optionIds = quote.premiums.map((premium) => premium.optionId);
    if (new Set(optionIds).size !== optionIds.length) {
      throw validationError([
        {
          location: 'body',
          path: `quotes.${index}.premiums`,
          message: 'Each option once per insurer',
        },
      ]);
    }
    const stray = Object.keys(quote.responses).find((key) => !lines.has(key));
    if (stray) {
      throw validationError([
        {
          location: 'body',
          path: `quotes.${index}.responses.${stray}`,
          message: 'This line is no longer on the case; reload it',
        },
      ]);
    }
    const strayCondition = quote.accepted.find((key) => !conditionIds.has(key));
    if (strayCondition) {
      throw validationError([
        {
          location: 'body',
          path: `quotes.${index}.accepted`,
          message: 'A warranty or clause is no longer on the case; reload it',
        },
      ]);
    }
  });
  const total = specialtyTotalSumInsured(itemsOf(before));
  await withTransaction(async (session) => {
    await SpecialtyCaseModel.updateOne(
      { _id: before._id },
      {
        $set: {
          quotes: input.quotes.map((quote) => ({
            insurerId: new Types.ObjectId(quote.insurerId),
            paymentInFavourOf: quote.paymentInFavourOf,
            premiums: pricedPremiums(before.product, quote.premiums, total),
            responses: Object.fromEntries(
              Object.entries(quote.responses).filter(([, value]) => value.trim() !== ''),
            ),
            accepted: quote.accepted,
            extraConditions: quote.extraConditions,
          })),
          recommendedInsurerId: input.recommendedInsurerId
            ? new Types.ObjectId(input.recommendedInsurerId)
            : null,
          remarks: input.remarks,
          // The insurer accepted no longer quotes: the placement is chosen again.
          ...(before.placement &&
          !input.quotes.some((quote) => before.placement?.insurerId.equals(quote.insurerId))
            ? { placement: null }
            : {}),
          updatedBy: new Types.ObjectId(actor.id),
        },
      },
      { session },
    );
    await writeAudit(
      {
        userId: actor.id,
        action: AUDIT_ACTIONS.SPECIALTY_QUOTES_SAVED,
        entity: AUDIT_ENTITIES.SPECIALTY_CASE,
        entityId: id,
        before: {
          quotes: before.quotes.map((quote) => ({
            insurerId: quote.insurerId,
            premiums: quote.premiums,
          })),
          recommendedInsurerId: before.recommendedInsurerId,
        },
        after: {
          quotes: input.quotes.map((quote) => ({
            insurerId: quote.insurerId,
            premiums: quote.premiums,
          })),
          recommendedInsurerId: input.recommendedInsurerId,
          remarks: input.remarks,
        },
        requestId: actor.requestId,
      },
      session,
    );
  });
  return getSpecialtyCase(id);
}

/** The insurers the RFQ goes to and the day it was sent to each. */
export async function saveSpecialtyRfq(
  id: string,
  input: SpecialtyRfqInput,
  actor: Actor,
): Promise<SpecialtyCase> {
  const before = await loadCase(id);
  const ids = input.insurers.map((item) => new Types.ObjectId(item.insurerId));
  if ((await InsurerModel.countDocuments({ _id: { $in: ids } })) !== ids.length) {
    throw validationError([
      { location: 'body', path: 'insurers', message: 'Choose insurers from the insurer master' },
    ]);
  }
  const missing = missingOf(before);
  if (input.insurers.some((item) => item.sentOn !== null) && missing.length > 0) {
    throw conflict(
      ERROR_CODES.CONFLICT,
      `Complete the Data Sheet before the RFQ goes out: ${missing.join('; ')}.`,
    );
  }
  await withTransaction(async (session) => {
    await SpecialtyCaseModel.updateOne(
      { _id: before._id },
      {
        $set: {
          rfqInsurers: input.insurers.map((item) => ({
            insurerId: new Types.ObjectId(item.insurerId),
            sentOn: item.sentOn,
          })),
          updatedBy: new Types.ObjectId(actor.id),
        },
      },
      { session },
    );
    await writeAudit(
      {
        userId: actor.id,
        action: AUDIT_ACTIONS.SPECIALTY_RFQ_SENT,
        entity: AUDIT_ENTITIES.SPECIALTY_CASE,
        entityId: id,
        before: { insurers: before.rfqInsurers },
        after: input,
        requestId: actor.requestId,
      },
      session,
    );
  });
  return getSpecialtyCase(id);
}

/**
 * The placement: the insurer and option accepted, which must have been quoted; with the policy
 * number the case is placed. There is no client approval step: the screen starts from the
 * insurer recommended on the QCR.
 */
export async function saveSpecialtyPlacement(
  id: string,
  input: SpecialtyPlacementInput,
  actor: Actor,
): Promise<SpecialtyCase> {
  const before = await loadCase(id);
  const quote = before.quotes.find((item) => item.insurerId.equals(input.insurerId));
  const premium = quote?.premiums.find((item) => item.optionId === input.optionId)?.netPremium;
  if (!quote || !premium) {
    throw validationError([
      {
        location: 'body',
        path: 'optionId',
        message: 'Choose an insurer and option with a premium quoted',
      },
    ]);
  }
  await withTransaction(async (session) => {
    await SpecialtyCaseModel.updateOne(
      { _id: before._id },
      {
        $set: {
          placement: {
            insurerId: new Types.ObjectId(input.insurerId),
            optionId: input.optionId,
            policyNumber: input.policyNumber,
            policyStart: input.policyStart,
            policyEnd: input.policyEnd,
            updatedAt: new Date(),
          },
          updatedBy: new Types.ObjectId(actor.id),
        },
      },
      { session },
    );
    await writeAudit(
      {
        userId: actor.id,
        action: AUDIT_ACTIONS.SPECIALTY_PLACEMENT_SAVED,
        entity: AUDIT_ENTITIES.SPECIALTY_CASE,
        entityId: id,
        before: { placement: before.placement ?? null },
        after: input,
        requestId: actor.requestId,
      },
      session,
    );
  });
  return getSpecialtyCase(id);
}

/** Records a document download. */
export async function auditSpecialtyDownload(
  id: string,
  kind: string,
  format: string,
  actor: Actor,
) {
  await writeAudit({
    userId: actor.id,
    action: AUDIT_ACTIONS.SPECIALTY_DOCUMENT_DOWNLOADED,
    entity: AUDIT_ENTITIES.SPECIALTY_CASE,
    entityId: id,
    after: { kind, format },
    requestId: actor.requestId,
  });
}
