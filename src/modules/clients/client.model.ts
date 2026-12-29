import { Schema, model, type Types } from 'mongoose';

export interface ContactDoc {
  name: string;
  designation: string | null;
  email: string | null;
  phone: string | null;
}

export interface OccupancyRefDoc {
  tacCode: string;
  description: string;
}

export interface AddressDoc {
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
}

export interface ClientDoc {
  _id: Types.ObjectId;
  name: string;
  /** Lower-case name, for sorting. */
  nameKey: string;
  /** Upper case without spaces. Null for an insured without GST registration. */
  gstin: string | null;
  /** Further GST registrations; missing on older clients. */
  otherGstins?: string[];
  address: AddressDoc;
  contacts: ContactDoc[];
  /** Null until known (clients migrated from another system may arrive without it). */
  natureOfBusiness: string | null;
  /** The occupancy as it was in the active master when chosen; null until known. */
  occupancy: OccupancyRefDoc | null;
  /** Further occupancies; missing on older clients. */
  otherOccupancies?: OccupancyRefDoc[];
  /** KYC: the PAN, or null. */
  pan: string | null;
  /** KYC: the Aadhaar number, encrypted (field-crypto); never sent to the browser as is. */
  aadhaarCipher: string | null;
  /** The Aadhaar number's last 4 digits, for showing it masked. */
  aadhaarLast4: string | null;
  createdBy: Types.ObjectId | null;
  updatedBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const nullableString = { type: String, default: null };

export const contactSchema = new Schema<ContactDoc>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    designation: nullableString,
    email: nullableString,
    phone: nullableString,
  },
  { _id: false, strict: 'throw' },
);

export const occupancyRefSchema = new Schema<OccupancyRefDoc>(
  {
    tacCode: { type: String, required: true },
    description: { type: String, required: true },
  },
  { _id: false, strict: 'throw' },
);

export const addressSchema = new Schema<AddressDoc>(
  {
    line1: { type: String, required: true, maxlength: 200 },
    line2: nullableString,
    city: { type: String, required: true, maxlength: 100 },
    state: { type: String, required: true, maxlength: 100 },
    pincode: { type: String, required: true, match: /^\d{6}$/ },
  },
  { _id: false, strict: 'throw' },
);

const clientSchema = new Schema<ClientDoc>(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    nameKey: { type: String, required: true },
    gstin: { type: String, default: null, match: /^[0-9A-Z]{15}$/ },
    otherGstins: { type: [{ type: String, match: /^[0-9A-Z]{15}$/ }], default: undefined },
    address: { type: addressSchema, required: true },
    contacts: { type: [contactSchema], default: [] },
    natureOfBusiness: { type: String, default: null, maxlength: 300 },
    occupancy: { type: occupancyRefSchema, default: null },
    otherOccupancies: { type: [occupancyRefSchema], default: undefined },
    pan: { type: String, default: null, match: /^[A-Z]{5}\d{4}[A-Z]$/ },
    aadhaarCipher: { type: String, default: null },
    aadhaarLast4: { type: String, default: null, match: /^\d{4}$/ },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { collection: 'clients', timestamps: true, strict: 'throw' },
);

// One client per GSTIN. Clients without a GSTIN are not indexed, so any number may have none.
clientSchema.index(
  { gstin: 1 },
  { unique: true, partialFilterExpression: { gstin: { $type: 'string' } } },
);
// Finding the client a further registration belongs to.
clientSchema.index({ otherGstins: 1 }, { sparse: true });
// The list's name order, with the id breaking ties for the cursor.
clientSchema.index({ nameKey: 1, _id: 1 });

export const ClientModel = model<ClientDoc>('Client', clientSchema);
