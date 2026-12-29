import {
  maskAadhaar,
  type Address,
  type Client,
  type ClientLocation,
  type Contact,
  type OccupancyRef,
} from '../../shared/index.ts';
import type { ClientLocationDoc } from './client-location.model.ts';
import type { AddressDoc, ClientDoc, ContactDoc, OccupancyRefDoc } from './client.model.ts';

export function toContactDto(contact: ContactDoc): Contact {
  return {
    name: contact.name,
    designation: contact.designation,
    email: contact.email,
    phone: contact.phone,
  };
}

export function toAddressDto(address: AddressDoc): Address {
  return {
    line1: address.line1,
    line2: address.line2,
    city: address.city,
    state: address.state,
    pincode: address.pincode,
  };
}

function toOccupancyRefDto(occupancy: OccupancyRefDoc): OccupancyRef {
  return { tacCode: occupancy.tacCode, description: occupancy.description };
}

export function toClientDto(doc: ClientDoc, locationCount: number): Client {
  return {
    id: doc._id.toHexString(),
    name: doc.name,
    gstin: doc.gstin,
    otherGstins: [...(doc.otherGstins ?? [])],
    address: toAddressDto(doc.address),
    contacts: doc.contacts.map(toContactDto),
    natureOfBusiness: doc.natureOfBusiness ?? null,
    occupancy: doc.occupancy ? toOccupancyRefDto(doc.occupancy) : null,
    otherOccupancies: (doc.otherOccupancies ?? []).map(toOccupancyRefDto),
    // Clients saved before KYC have neither.
    pan: doc.pan ?? null,
    aadhaarMasked: doc.aadhaarLast4 ? maskAadhaar(doc.aadhaarLast4) : null,
    locationCount,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

/** Every occupancy of a client as the documents print it, the main one first; null: none known. */
export function occupancyText(
  client: Pick<ClientDoc, 'occupancy' | 'otherOccupancies'>,
): string | null {
  const all = [...(client.occupancy ? [client.occupancy] : []), ...(client.otherOccupancies ?? [])];
  return all.length > 0
    ? all.map((item) => `${item.tacCode} — ${item.description}`).join('; ')
    : null;
}

/** The fields recorded in audit before/after snapshots for a client. */
export function toClientAuditView(client: Client) {
  return {
    name: client.name,
    gstin: client.gstin,
    otherGstins: client.otherGstins,
    address: client.address,
    contacts: client.contacts,
    natureOfBusiness: client.natureOfBusiness,
    pan: client.pan,
    // Masked: the audit log never holds the full Aadhaar number.
    aadhaar: client.aadhaarMasked,
    occupancy: client.occupancy,
    otherOccupancies: client.otherOccupancies,
  };
}

export function toClientLocationDto(doc: ClientLocationDoc): ClientLocation {
  return {
    id: doc._id.toHexString(),
    clientId: doc.clientId.toHexString(),
    name: doc.name,
    address: toAddressDto(doc.address),
    district: doc.district,
    eqZone: doc.eqZone,
    occupancy: doc.occupancy ? toOccupancyRefDto(doc.occupancy) : null,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

/** The fields recorded in audit before/after snapshots for a risk location. */
export function toClientLocationAuditView(location: ClientLocation) {
  return {
    clientId: location.clientId,
    name: location.name,
    address: location.address,
    district: location.district,
    eqZone: location.eqZone,
    occupancy: location.occupancy,
  };
}
