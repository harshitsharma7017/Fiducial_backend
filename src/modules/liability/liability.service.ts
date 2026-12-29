import { continuesPolicy } from '../../shared/case-types.ts';
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITIES,
  ERROR_CODES,
  LIABILITY_ADDON_LISTS,
  LIABILITY_FEATURES,
  LIABILITY_REFERENCE_PREFIXES,
  formatIndianNumber,
  liabilityLineLabel,
  liabilityMissing,
  liabilityPremium,
  liabilityStage,
  printOptionsOf,
  type DataSheetVersionsResponse,
  type CreateLiabilityCaseRequest,
  type LiabilityCase,
  type LiabilityCaseSummary,
  type LiabilityOwnersResponse,
  type LiabilityDataSheetInput,
  type LiabilityPlacementInput,
  type LiabilityProduct,
  type LiabilityQuotesInput,
  type LiabilityRfqInput,
  type LiabilityTemplate,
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
import { LiabilityCaseModel, type LiabilityCaseDoc } from './liability-case.model.ts';
import { answerKeysOf, liabilityTemplate } from './liability-templates.ts';

// Liability cases: created for a client with the policy period and the date quotes are needed by
// (both required, as on Property), the client's format as the starting Data Sheet, edited, sent
// to insurers, quoted per limit option and premium line, compared and placed with the insurer
// recommended on the QCR.

/** CGL-2026-0001: a yearly series per product, in IST. */
async function nextReference(
  product: LiabilityProduct,
  session: mongo.ClientSession,
): Promise<string> {
  const year = istDay(new Date()).slice(0, 4);
  const prefix = LIABILITY_REFERENCE_PREFIXES[product];
  const counter = await CounterModel.findOneAndUpdate(
    { _id: `liability-${prefix}-${year}` },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after', session },
  ).lean();
  return `${prefix}-${year}-${String(counter?.seq ?? 1).padStart(4, '0')}`;
}

/** A Map read with lean() is a plain object; a hydrated one is a Map. */
const recordOf = (value: Map<string, string> | Record<string, string> | null | undefined) =>
  value instanceof Map ? Object.fromEntries(value) : { ...(value ?? {}) };

/** The RFQ, at this version of the Data Sheet, has gone to an insurer. */
const isSent = (doc: Pick<LiabilityCaseDoc, 'rfqInsurers'>) =>
  (doc.rfqInsurers ?? []).some((item) => item.sentOn !== null);

/** The policy number is recorded: the Data Sheet is then locked, as on Property. */
const isPlaced = (doc: Pick<LiabilityCaseDoc, 'placement'>) => Boolean(doc.placement?.policyNumber);

const quotedAny = (doc: Pick<LiabilityCaseDoc, 'quotes'>) =>
  doc.quotes.some((quote) => quote.premiums.some((premium) => premium.netPremium));

async function loadCase(id: string): Promise<LiabilityCaseDoc> {
  const doc = await LiabilityCaseModel.findById(id).lean<LiabilityCaseDoc>();
  if (!doc) throw notFound('Liability case not found');
  return doc;
}

const termsOf = (rows: LiabilityCaseDoc['coverages']) =>
  rows.map((row) => ({
    id: row.id,
    group: row.group ?? null,
    label: row.label,
    existing: row.existing ?? null,
    proposed: row.proposed ?? null,
  }));

/** The case as the API returns it. */
export async function toLiabilityCase(doc: LiabilityCaseDoc): Promise<LiabilityCase> {
  const [client, owner, insurers] = await Promise.all([
    ClientModel.findById(doc.clientId, { name: 1, gstin: 1, address: 1 }).lean(),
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
  const sheet = {
    natureOfBusiness: doc.natureOfBusiness,
    website: doc.website,
    riskLocations: [...doc.riskLocations],
    options: doc.options.map((option) => ({
      id: option.id,
      label: option.label,
      limit: option.limit ?? null,
    })),
    variants: doc.variants.map((variant) => ({ id: variant.id, label: variant.label })),
    deductibles: termsOf(doc.deductibles),
    coverages: termsOf(doc.coverages),
    exclusions: termsOf(doc.exclusions),
    subjectivities: [...doc.subjectivities],
    lifts: doc.lifts.map((lift) => ({ ...lift })),
    existing: doc.existing ? { ...doc.existing } : null,
  };
  const placement = doc.placement ?? null;
  const placedQuote = placement
    ? doc.quotes.find((quote) => quote.insurerId.equals(placement.insurerId))
    : undefined;
  const placedNet = placement
    ? (placedQuote?.premiums.find(
        (premium) =>
          premium.optionId === placement.optionId &&
          (premium.variantId ?? null) === (placement.variantId ?? null),
      )?.netPremium ?? null)
    : null;
  const missing = liabilityMissing(doc.product, doc.type, sheet);
  const placedOption = placement
    ? doc.options.find((option) => option.id === placement.optionId)
    : undefined;
  return {
    id: doc._id.toHexString(),
    reference: doc.reference,
    product: doc.product,
    type: doc.type,
    stage: liabilityStage({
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
    },
    gstRatePercent: doc.gstRatePercent,
    dueDate: doc.dueDate,
    policyStart: doc.policyStart,
    policyEnd: doc.policyEnd,
    ...sheet,
    answers: recordOf(doc.answers),
    quotes: doc.quotes.map((quote) => ({
      insurerId: quote.insurerId.toHexString(),
      insurerName: nameOf(quote.insurerId),
      paymentInFavourOf: quote.paymentInFavourOf ?? null,
      premiums: quote.premiums.map((premium) => ({
        optionId: premium.optionId,
        variantId: premium.variantId ?? null,
        netPremium: premium.netPremium ?? null,
      })),
      responses: recordOf(quote.responses),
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
          variantId: placement.variantId ?? null,
          choiceLabel: `${liabilityLineLabel(sheet, placement.optionId, placement.variantId ?? null)}${
            placedOption?.limit ? ` (₹${formatIndianNumber(placedOption.limit, 0)})` : ''
          }`,
          premium: placedNet ? liabilityPremium(placedNet, doc.gstRatePercent) : null,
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
export async function getLiabilityCase(id: string, version?: number): Promise<LiabilityCase> {
  return toLiabilityCase(await caseAtVersion('LIABILITY', await loadCase(id), version));
}

/** The versions of the case's Data Sheet. */
export async function liabilityDataSheetVersions(id: string): Promise<DataSheetVersionsResponse> {
  const doc = await loadCase(id);
  return dataSheetVersions('LIABILITY', doc._id, doc.dataSheetVersion ?? 1);
}

export async function listLiabilityCases(
  product?: LiabilityProduct,
): Promise<{ items: LiabilityCaseSummary[] }> {
  const docs = await LiabilityCaseModel.find(product ? { product } : {}, {
    answers: 0,
    coverages: 0,
    exclusions: 0,
    deductibles: 0,
  })
    .sort({ updatedAt: -1 })
    .limit(500)
    .lean<LiabilityCaseDoc[]>();
  const clients = await ClientModel.find(
    { _id: { $in: [...new Set(docs.map((doc) => doc.clientId.toHexString()))] } },
    { name: 1 },
  ).lean();
  const clientName = new Map(clients.map((client) => [client._id.toHexString(), client.name]));
  return {
    items: docs.map((doc) => {
      const missing = liabilityMissing(doc.product, doc.type, doc);
      return {
        id: doc._id.toHexString(),
        reference: doc.reference,
        product: doc.product,
        type: doc.type,
        stage: liabilityStage({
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
        limit: doc.options[0]?.limit ?? null,
        insurers: doc.quotes.length,
        ready: missing.length === 0,
        updatedAt: doc.updatedAt.toISOString(),
      };
    }),
  };
}

/** Active staff who can be assigned a liability case: those who may edit liability cases. */
export async function listLiabilityOwners(): Promise<LiabilityOwnersResponse> {
  const users = await UserModel.find(await usersWithPermission('liability.edit'), {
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
export async function getLiabilityTemplate(product: LiabilityProduct): Promise<LiabilityTemplate> {
  const list = LIABILITY_ADDON_LISTS[product];
  const addons = (await catalogItems('addons'))
    .filter((item) => item.list === list && item.active)
    .map((item) => item.name);
  return liabilityTemplate(product, addons);
}

/**
 * Creates a case for a client. Its Data Sheet starts from the client's format for the product:
 * the limit options, premium lines, deductibles, coverages and add-ons, exclusions and
 * subjectivities; the nature of business is the client's. A renewal or roll over starts with an
 * empty policy in force.
 */
export async function createLiabilityCase(
  input: CreateLiabilityCaseRequest,
  actor: Actor,
  options: { defaultGstRatePercent: string },
): Promise<LiabilityCase> {
  const client = await ClientModel.findById(input.clientId, { natureOfBusiness: 1 }).lean();
  if (!client) {
    throw validationError([{ location: 'body', path: 'clientId', message: 'Choose a client' }]);
  }
  const now = new Date();
  const gstRatePercent = await taxRatePercentOn('GST', istDay(now), options.defaultGstRatePercent);
  const template = liabilityTemplate(input.product);
  const userId = new Types.ObjectId(actor.id);
  const ownerId = input.ownerId ? new Types.ObjectId(input.ownerId) : userId;
  if (input.ownerId) {
    const owner = await UserModel.exists({
      _id: ownerId,
      ...(await usersWithPermission('liability.edit')),
    });
    if (!owner) {
      throw validationError([
        {
          location: 'body',
          path: 'ownerId',
          message: 'Choose active staff who can edit liability cases',
        },
      ]);
    }
  }
  const id = await withTransaction(async (session) => {
    const reference = await nextReference(input.product, session);
    const [doc] = await LiabilityCaseModel.create(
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
          natureOfBusiness: client.natureOfBusiness || null,
          website: null,
          riskLocations: LIABILITY_FEATURES[input.product].riskLocations ? input.riskLocations : [],
          options: template.options,
          variants: template.variants,
          deductibles: template.deductibles,
          coverages: template.coverages,
          exclusions: template.exclusions,
          subjectivities: template.subjectivities,
          lifts: [],
          existing: continuesPolicy(input.type)
            ? {
                policyNumber: null,
                insurer: null,
                limit: null,
                netPremium: null,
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
        action: AUDIT_ACTIONS.LIABILITY_CASE_CREATED,
        entity: AUDIT_ENTITIES.LIABILITY_CASE,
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
  return getLiabilityCase(id);
}

/**
 * Saves the Data Sheet. An option or premium line removed takes its quoted premiums with it, a
 * line removed its insurers' answers; the policy in force is a renewal's or roll over's only.
 * Blank answers to the proposal form are dropped.
 */
export async function saveLiabilityDataSheet(
  id: string,
  input: LiabilityDataSheetInput,
  actor: Actor,
): Promise<LiabilityCase> {
  const before = await loadCase(id);
  if (isPlaced(before)) {
    throw conflict(
      ERROR_CODES.CONFLICT,
      'The policy is placed, so the Data Sheet can no longer be changed.',
    );
  }
  const known = answerKeysOf(before.product);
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
  const answers = Object.fromEntries(
    Object.entries(input.answers)
      .map(([key, value]) => [key, value.trim()] as const)
      .filter(([, value]) => value !== ''),
  );
  const options = new Set(input.options.map((option) => option.id));
  const variants = new Set(input.variants.map((variant) => variant.id));
  const lineKept = (optionId: string, variantId: string | null) =>
    options.has(optionId) &&
    (input.variants.length === 0
      ? variantId === null
      : variantId !== null && variants.has(variantId));
  const terms = new Set(
    [...input.deductibles, ...input.coverages, ...input.exclusions].map((row) => row.id),
  );
  const placementKept =
    before.placement && lineKept(before.placement.optionId, before.placement.variantId ?? null);
  const sheet = {
    ...input,
    answers,
    existing: continuesPolicy(before.type) ? input.existing : null,
  };
  const actorId = new Types.ObjectId(actor.id);
  const revision = reviseDataSheet(
    'LIABILITY',
    before,
    await toLiabilityCase(before),
    sheet,
    actorId,
  );
  await withTransaction(async (session) => {
    const saved = await LiabilityCaseModel.updateOne(
      { _id: before._id, ...revision.guard },
      {
        $set: {
          ...sheet,
          quotes: before.quotes.map((quote) => ({
            insurerId: quote.insurerId,
            paymentInFavourOf: quote.paymentInFavourOf,
            premiums: quote.premiums.filter((premium) =>
              lineKept(premium.optionId, premium.variantId ?? null),
            ),
            responses: Object.fromEntries(
              Object.entries(recordOf(quote.responses)).filter(([key]) => terms.has(key)),
            ),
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
        action: AUDIT_ACTIONS.LIABILITY_CASE_UPDATED,
        entity: AUDIT_ENTITIES.LIABILITY_CASE,
        entityId: id,
        before: {
          dueDate: before.dueDate,
          policyStart: before.policyStart,
          policyEnd: before.policyEnd,
          options: before.options,
          variants: before.variants,
          coverages: before.coverages.length,
          deductibles: before.deductibles.length,
          exclusions: before.exclusions.length,
          answers: Object.keys(recordOf(before.answers)).length,
        },
        after: {
          dueDate: input.dueDate,
          policyStart: input.policyStart,
          policyEnd: input.policyEnd,
          options: input.options,
          variants: input.variants,
          coverages: input.coverages.length,
          deductibles: input.deductibles.length,
          exclusions: input.exclusions.length,
          answers: Object.keys(answers).length,
        },
        requestId: actor.requestId,
      },
      session,
    );
  });
  return getLiabilityCase(id);
}

/**
 * Saves the insurers' quotes: a net premium per limit option and premium line, the insurer's
 * answer to each deductible, coverage and exclusion line, the payee, the insurer recommended on
 * the QCR and remarks. Only insurers on the RFQ quote, as on the other lines.
 */
export async function saveLiabilityQuotes(
  id: string,
  input: LiabilityQuotesInput,
  actor: Actor,
): Promise<LiabilityCase> {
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
  const variants = new Set(before.variants.map((variant) => variant.id));
  const terms = new Set(
    [...before.deductibles, ...before.coverages, ...before.exclusions].map((row) => row.id),
  );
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
      const variantOk =
        before.variants.length === 0
          ? premium.variantId === null
          : premium.variantId !== null && variants.has(premium.variantId);
      if (!options.has(premium.optionId) || !variantOk) {
        throw validationError([
          {
            location: 'body',
            path: `quotes.${index}.premiums.${line}`,
            message: 'This option is no longer on the case; reload it',
          },
        ]);
      }
    });
    const lines = quote.premiums.map((premium) => `${premium.optionId}|${premium.variantId}`);
    if (new Set(lines).size !== lines.length) {
      throw validationError([
        {
          location: 'body',
          path: `quotes.${index}.premiums`,
          message: 'Each option once per insurer',
        },
      ]);
    }
    const stray = Object.keys(quote.responses).find((key) => !terms.has(key));
    if (stray) {
      throw validationError([
        {
          location: 'body',
          path: `quotes.${index}.responses.${stray}`,
          message: 'This line is no longer on the case; reload it',
        },
      ]);
    }
  });
  await withTransaction(async (session) => {
    await LiabilityCaseModel.updateOne(
      { _id: before._id },
      {
        $set: {
          quotes: input.quotes.map((quote) => ({
            insurerId: new Types.ObjectId(quote.insurerId),
            paymentInFavourOf: quote.paymentInFavourOf,
            premiums: quote.premiums,
            responses: Object.fromEntries(
              Object.entries(quote.responses).filter(([, value]) => value.trim() !== ''),
            ),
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
        action: AUDIT_ACTIONS.LIABILITY_QUOTES_SAVED,
        entity: AUDIT_ENTITIES.LIABILITY_CASE,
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
  return getLiabilityCase(id);
}

/** The insurers the RFQ goes to and the day it was sent to each. */
export async function saveLiabilityRfq(
  id: string,
  input: LiabilityRfqInput,
  actor: Actor,
): Promise<LiabilityCase> {
  const before = await loadCase(id);
  const ids = input.insurers.map((item) => new Types.ObjectId(item.insurerId));
  if ((await InsurerModel.countDocuments({ _id: { $in: ids } })) !== ids.length) {
    throw validationError([
      { location: 'body', path: 'insurers', message: 'Choose insurers from the insurer master' },
    ]);
  }
  const missing = liabilityMissing(before.product, before.type, before);
  if (input.insurers.some((item) => item.sentOn !== null) && missing.length > 0) {
    throw conflict(
      ERROR_CODES.CONFLICT,
      `Complete the Data Sheet before the RFQ goes out: ${missing.join('; ')}.`,
    );
  }
  await withTransaction(async (session) => {
    await LiabilityCaseModel.updateOne(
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
        action: AUDIT_ACTIONS.LIABILITY_RFQ_SENT,
        entity: AUDIT_ENTITIES.LIABILITY_CASE,
        entityId: id,
        before: { insurers: before.rfqInsurers },
        after: input,
        requestId: actor.requestId,
      },
      session,
    );
  });
  return getLiabilityCase(id);
}

/**
 * The placement: the insurer, option and premium line accepted, which must have been quoted;
 * with the policy number the case is placed. There is no client approval step: the screen starts
 * from the insurer recommended on the QCR.
 */
export async function saveLiabilityPlacement(
  id: string,
  input: LiabilityPlacementInput,
  actor: Actor,
): Promise<LiabilityCase> {
  const before = await loadCase(id);
  const quote = before.quotes.find((item) => item.insurerId.equals(input.insurerId));
  const premium = quote?.premiums.find(
    (item) => item.optionId === input.optionId && (item.variantId ?? null) === input.variantId,
  )?.netPremium;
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
    await LiabilityCaseModel.updateOne(
      { _id: before._id },
      {
        $set: {
          placement: {
            insurerId: new Types.ObjectId(input.insurerId),
            optionId: input.optionId,
            variantId: input.variantId,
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
        action: AUDIT_ACTIONS.LIABILITY_PLACEMENT_SAVED,
        entity: AUDIT_ENTITIES.LIABILITY_CASE,
        entityId: id,
        before: { placement: before.placement ?? null },
        after: input,
        requestId: actor.requestId,
      },
      session,
    );
  });
  return getLiabilityCase(id);
}

/** Records a document download. */
export async function auditLiabilityDownload(
  id: string,
  kind: string,
  format: string,
  actor: Actor,
) {
  await writeAudit({
    userId: actor.id,
    action: AUDIT_ACTIONS.LIABILITY_DOCUMENT_DOWNLOADED,
    entity: AUDIT_ENTITIES.LIABILITY_CASE,
    entityId: id,
    after: { kind, format },
    requestId: actor.requestId,
  });
}
