import { z } from 'zod';
import {
  CursorSchema,
  IsoDateTimeSchema,
  LimitSchema,
  ObjectIdSchema,
  blankAsNull,
  paginatedSchema,
} from './common.ts';
import {
  AddressInputSchema,
  AddressLineSchema,
  AddressSchema,
  CitySchema,
  ContactSchema,
  ContactsInputSchema,
} from './contacts.ts';
import { GstinSchema } from './gst.ts';
import { EqZoneSchema, PincodeValueSchema, TacCodeSchema } from './masters.ts';

/** An occupancy as it was in the master when chosen: the code and its description. */
export const OccupancyRefSchema = z.object({
  tacCode: z.string(),
  description: z.string(),
});
export type OccupancyRef = z.infer<typeof OccupancyRefSchema>;

export const SearchTextSchema = z.string().trim().max(100, 'Search text is too long');

// Client master (M-1): the insured, as the Data Sheet names it.

/** The PAN: 5 letters, 4 digits, a letter (for example ABCDE1234F). */
export const PanSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/\s/g, '').toUpperCase())
  .pipe(
    z.string().regex(/^[A-Z]{5}\d{4}[A-Z]$/, 'Enter the PAN as 5 letters, 4 digits and a letter'),
  );

// Verhoeff's tables: the Aadhaar number's last digit checks the other eleven.
const VERHOEFF_D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];
const VERHOEFF_P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];
/** True when the number's Verhoeff check digit is right. */
export function verhoeffValid(digits: string): boolean {
  let check = 0;
  [...digits].reverse().forEach((digit, index) => {
    check = VERHOEFF_D[check]![VERHOEFF_P[index % 8]![Number(digit)]!]!;
  });
  return check === 0;
}

/** The Aadhaar number: 12 digits (spaces or hyphens allowed), not starting 0 or 1, check digit right. */
export const AadhaarSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s-]/g, ''))
  .pipe(
    z
      .string()
      .regex(/^[2-9]\d{11}$/, 'Enter the 12-digit Aadhaar number')
      .refine(verhoeffValid, 'This is not a valid Aadhaar number: check the digits'),
  );

/** An Aadhaar number as shown: only its last 4 digits. */
export const maskAadhaar = (last4: string) => `XXXX-XXXX-${last4}`;

/** Further occupancies and GST registrations of one client. */
export const MAX_OTHER_OCCUPANCIES = 20;
export const MAX_OTHER_GSTINS = 40;

/** The PAN a GSTIN holds: its 3rd to 12th characters. */
export const panOfGstin = (gstin: string) => gstin.slice(2, 12);

export const CreateClientRequestSchema = z.strictObject({
  /** "Name of the Insured" on the Data Sheet. */
  name: z.string().trim().min(1, 'Enter the insured name').max(200, 'Name is too long'),
  /** Null for an insured without GST registration. Unique across clients when present. */
  gstin: blankAsNull(GstinSchema),
  /** The client's further GST registrations (other states or units). */
  otherGstins: z
    .array(GstinSchema)
    .max(MAX_OTHER_GSTINS, `Add at most ${MAX_OTHER_GSTINS} registrations`)
    .optional(),
  /** "Communication Address" on the Data Sheet. */
  address: AddressInputSchema,
  contacts: ContactsInputSchema,
  /**
   * Blank or left out when not yet known (e.g. a client migrated from another system); fill in
   * later. Optional rather than defaulted, so an update that leaves it out does not clear it.
   */
  natureOfBusiness: blankAsNull(
    z.string().trim().max(300, 'Nature of business is too long'),
  ).optional(),
  /**
   * TAC code in the active occupancy master: the client's main occupancy. Blank or left out when
   * not yet known; the RFQ of a Property proposal needs it.
   */
  occupancyCode: blankAsNull(TacCodeSchema).optional(),
  /** The client's further occupancies, each by its TAC code. */
  otherOccupancyCodes: z
    .array(TacCodeSchema)
    .max(MAX_OTHER_OCCUPANCIES, `Add at most ${MAX_OTHER_OCCUPANCIES} occupancies`)
    .optional(),
  /** KYC: the client's PAN. Optional; left out of an update, it stays as it is. */
  pan: blankAsNull(PanSchema).optional(),
  /**
   * KYC: the client's Aadhaar number. Kept encrypted and only ever shown masked (last 4 digits);
   * left out of an update, it stays as it is; blank clears it.
   */
  aadhaar: blankAsNull(AadhaarSchema).optional(),
});
export type CreateClientRequest = z.infer<typeof CreateClientRequestSchema>;
/** What a form holds before parsing: blank optional fields are "". */
export type CreateClientFormValues = z.input<typeof CreateClientRequestSchema>;

/**
 * A new client: its GSTIN, or its PAN when it has no GST registration (client review, 28 Dec
 * 2026). Clients recorded before, or imported, may have neither.
 */
export const NewClientRequestSchema = CreateClientRequestSchema.refine(
  (client) => Boolean(client.gstin || client.pan),
  {
    path: ['gstin'],
    message: 'Enter the GSTIN, or the PAN when the client has no GST registration',
    // Said along with what else is wrong, not after it is put right.
    when: ({ value }) => typeof value === 'object' && value !== null,
  },
);

/** Only the fields sent are changed; contacts are replaced as a whole. */
export const UpdateClientRequestSchema = CreateClientRequestSchema.partial().refine(
  (body) => Object.keys(body).length > 0,
  'Provide at least one field to change',
);
export type UpdateClientRequest = z.infer<typeof UpdateClientRequestSchema>;

export const ClientSchema = z.object({
  id: ObjectIdSchema,
  name: z.string(),
  gstin: z.string().nullable(),
  otherGstins: z.array(z.string()).default([]),
  address: AddressSchema,
  contacts: z.array(ContactSchema),
  natureOfBusiness: z.string().nullable(),
  occupancy: OccupancyRefSchema.nullable(),
  otherOccupancies: z.array(OccupancyRefSchema).default([]),
  pan: z.string().nullable(),
  /** The Aadhaar number masked (XXXX-XXXX-1234); the full number only through its reveal. */
  aadhaarMasked: z.string().nullable(),
  locationCount: z.number().int(),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
});
export type Client = z.infer<typeof ClientSchema>;

/** Clients in name order. q matches words in the name or the start of the GSTIN. */
export const ClientListQuerySchema = z.strictObject({
  q: SearchTextSchema.optional(),
  limit: LimitSchema,
  cursor: CursorSchema.optional(),
});
export type ClientListQuery = z.infer<typeof ClientListQuerySchema>;

export const ClientListResponseSchema = paginatedSchema(ClientSchema);
export type ClientListResponse = z.infer<typeof ClientListResponseSchema>;

export const ClientIdParamsSchema = z.strictObject({ id: ObjectIdSchema });

// Risk locations (M-2): any number per client.

export const CreateClientLocationRequestSchema = z.strictObject({
  /** How the client refers to the site, for example "Plant 2" or "Bhiwandi godown". */
  name: z
    .string()
    .trim()
    .min(1, 'Name the location, for example Plant 2')
    .max(120, 'Name is too long'),
  line1: AddressLineSchema,
  line2: blankAsNull(z.string().trim().max(200, 'Address line is too long')),
  city: CitySchema,
  /** Must be in the active pincode master, which supplies the state, district and EQ zone. */
  pincode: PincodeValueSchema,
  /** Null when the location has the client's occupancy. */
  occupancyCode: blankAsNull(TacCodeSchema),
});
export type CreateClientLocationRequest = z.infer<typeof CreateClientLocationRequestSchema>;
/** What a form holds before parsing: blank optional fields are "". */
export type CreateClientLocationFormValues = z.input<typeof CreateClientLocationRequestSchema>;

export const UpdateClientLocationRequestSchema = CreateClientLocationRequestSchema.partial().refine(
  (body) => Object.keys(body).length > 0,
  'Provide at least one field to change',
);
export type UpdateClientLocationRequest = z.infer<typeof UpdateClientLocationRequestSchema>;

export const ClientLocationSchema = z.object({
  id: ObjectIdSchema,
  clientId: ObjectIdSchema,
  name: z.string(),
  address: AddressSchema,
  district: z.string(),
  eqZone: EqZoneSchema.nullable(),
  /** Null when the location has the client's occupancy. */
  occupancy: OccupancyRefSchema.nullable(),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
});
export type ClientLocation = z.infer<typeof ClientLocationSchema>;

/** Locations in the order they were added. */
export const ClientLocationListQuerySchema = z.strictObject({
  limit: LimitSchema,
  cursor: CursorSchema.optional(),
});
export type ClientLocationListQuery = z.infer<typeof ClientLocationListQuerySchema>;

export const ClientLocationListResponseSchema = paginatedSchema(ClientLocationSchema);
export type ClientLocationListResponse = z.infer<typeof ClientLocationListResponseSchema>;

export const ClientLocationParamsSchema = z.strictObject({
  id: ObjectIdSchema,
  locationId: ObjectIdSchema,
});

/** GET /clients/{id}/aadhaar: the full Aadhaar number, for those allowed to see it (audited). */
export const ClientAadhaarSchema = z.object({ aadhaar: z.string().nullable() });
