import { Schema, model, type Types } from 'mongoose';
import {
  QCR_IMPORT_LINES,
  QCR_IMPORT_STATUSES,
  type QcrImportLine,
  type QcrImportStatus,
  type QcrReading,
} from '../../shared/index.ts';

// QCR import: a QCR uploaded as a PDF, what the OCR read from it, and the renewal created from it
// once a person checked the values. The file itself is in the file store; this keeps its key.

export interface QcrImportDoc {
  _id: Types.ObjectId;
  fileName: string;
  storageKey: string;
  contentType: string;
  status: QcrImportStatus;
  /** Validated by QcrReadingSchema before it is saved. */
  reading: QcrReading;
  /** The client suggested from the QCR, then the one the renewal was created for. */
  clientId: Types.ObjectId | null;
  /** The renewal created: its line, id and reference (the new proposal's number). */
  created: { line: QcrImportLine; id: Types.ObjectId; reference: string } | null;
  /** Set while the renewal is being created, so a second request cannot create another. */
  creatingSince: Date | null;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const qcrImportSchema = new Schema<QcrImportDoc>(
  {
    fileName: { type: String, required: true, maxlength: 200 },
    storageKey: { type: String, required: true },
    contentType: { type: String, required: true },
    status: { type: String, enum: QCR_IMPORT_STATUSES, required: true },
    reading: { type: Schema.Types.Mixed, required: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', default: null },
    created: {
      type: new Schema(
        {
          line: { type: String, enum: QCR_IMPORT_LINES, required: true },
          id: { type: Schema.Types.ObjectId, required: true },
          reference: { type: String, required: true },
        },
        { _id: false },
      ),
      default: null,
    },
    creatingSince: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { collection: 'qcr_imports', timestamps: true, strict: 'throw', minimize: false },
);
// The register lists the newest first.
qcrImportSchema.index({ createdAt: -1, _id: -1 });

export const QcrImportModel = model<QcrImportDoc>('QcrImport', qcrImportSchema);
