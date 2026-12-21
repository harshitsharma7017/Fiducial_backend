import { z } from 'zod';

// The add-on cover lists of the client's workbooks (M-6). In a module of their own because both the
// catalog (the add-on master) and proposals (the add-ons chosen on a case, C-4) use them.

export const ADDON_LISTS = [
  'FIRE_ADDITIONAL',
  'PAR',
  'SFSP',
  'BSUS_BLUS',
  'GHI',
  'GPI',
  'GTLI',
  'WC',
  'EMPLOYEE_BENEFITS',
  // The liability lines (Dec 2026), one list each: covers offered on a case beside its format's.
  'PUBLIC_LIABILITY',
  'PRODUCT_LIABILITY',
  'CGL',
  'D_AND_O',
  'PROFESSIONAL_INDEMNITY',
  'E_AND_O',
  'CYBER_CRIME',
  // Engineering, Marine and Miscellaneous lines (Dec 2026): covers offered beside the format's.
  'CAR_EAR',
  'CPM',
  'MARINE_CARGO',
  'CUSTOM_DUTY',
  'HOUSE_HOLDER',
  'JEWELLERS_BLOCK',
  'EVENT',
  'GOLFER',
] as const;

export type AddonList = (typeof ADDON_LISTS)[number];

export const ADDON_LIST_LABELS: Record<AddonList, string> = {
  FIRE_ADDITIONAL: 'Fire additional',
  PAR: 'PAR',
  SFSP: 'SFSP',
  BSUS_BLUS: 'BSUS & BLUS',
  GHI: 'GHI',
  GPI: 'GPI',
  GTLI: 'GTLI',
  WC: 'WC',
  EMPLOYEE_BENEFITS: 'Employee Benefits',
  PUBLIC_LIABILITY: 'Public Liability',
  PRODUCT_LIABILITY: 'Product Liability',
  CGL: 'CGL',
  D_AND_O: 'D&O',
  PROFESSIONAL_INDEMNITY: 'Professional Indemnity',
  E_AND_O: 'E&O',
  CYBER_CRIME: 'Cyber & Crime',
  CAR_EAR: 'CAR / EAR',
  CPM: 'Contractor’s Plant & Machinery',
  MARINE_CARGO: 'Marine Cargo',
  CUSTOM_DUTY: 'Custom Duty Package',
  HOUSE_HOLDER: 'House Holder',
  JEWELLERS_BLOCK: 'Jeweller’s Block',
  EVENT: 'Event',
  GOLFER: 'Golfer’s Indemnity',
};

/** The add-on list the Employee Benefits cases (GMC, GPA, GTLI) choose their covers from. */
export const EB_ADDON_LIST = 'EMPLOYEE_BENEFITS' satisfies AddonList;
export const MAX_EB_ADDONS = 50;

/**
 * The add-on covers asked for on an Employee Benefits case: names from the Employee Benefits list
 * of the add-on master (spelled as the master spells them by the API), or typed for the case.
 * Missing on cases saved before: none.
 */
export const EbAddonsSchema = z
  .array(z.string().trim().min(1).max(300))
  .max(MAX_EB_ADDONS, `Choose at most ${MAX_EB_ADDONS} add-on covers`)
  .refine(
    (names) => new Set(names.map((name) => name.toLowerCase())).size === names.length,
    'Each add-on cover once',
  )
  .default([]);

/**
 * The add-on lists offered for a product: those the product master names, else the lists whose
 * code contains the product's (BSUS and BLUS → BSUS & BLUS, PAR → PAR, SFSP → SFSP).
 */
export function addonListsForProduct(product: {
  code: string;
  addonLists?: readonly AddonList[] | null;
}): AddonList[] {
  if (product.addonLists && product.addonLists.length > 0) return [...product.addonLists];
  return ADDON_LISTS.filter((list) => list.split('_').includes(product.code));
}
