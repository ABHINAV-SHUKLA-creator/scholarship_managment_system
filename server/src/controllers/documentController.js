import { asyncHandler } from "../utils/asyncHandler.js";
import { Document } from "../models/Document.js";
import ApiError from "../utils/ApiError.js";
import fs from "fs/promises";
import { EDITABLE_STATUSES } from "../config/constants.js";
import { sha256File } from "../utils/hash.js";
import { sniffMime } from "../utils/fileType.js";
import { uploadedFilePath } from "../middleware/upload.js";
import { loadApplicationForView, loadOwnedApplication } from "../services/applicationAccess.js";
import { auditLog } from "../services/auditService.js";

/**
 * @desc    Upload a document
 * @route   POST /api/documents/upload
 * @access  Private (Applicant)
 */
const uploadDocument = asyncHandler(async (req, res) => {
  const { applicationId, type } = req.body;
  const file = req.file;

  if (!file) {
    throw new ApiError(400, "No file uploaded");
  }

  try {
    // the application must exist, belong to this applicant and still be editable
    const application = await loadOwnedApplication(req.user, applicationId);
    if (!EDITABLE_STATUSES.includes(application.status)) {
      throw new ApiError(409, `Documents cannot be changed while ${application.status}`);
    }

    // the browser-supplied mimetype can be faked: check the real file content
    const realMime = await sniffMime(file.path);
    if (!realMime || realMime !== file.mimetype) {
      throw new ApiError(400, "File content does not match its type");
    }

    // Compute the hash of the file (streamed, does not block the server)
    const hash = await sha256File(file.path);
    if (await Document.exists({ applicationId, type, fileHash: hash })) {
      throw new ApiError(409, "This exact file was already uploaded for this document type");
    }

    // new version: older versions are kept but no longer "current"
    const latest = await Document.findOne({ applicationId, type }).sort({ version: -1 });
    await Document.updateMany({ applicationId, type, isCurrent: true }, { isCurrent: false });

    // Save the document record
    const document = await Document.create({
      applicationId,
      type,
      originalName: file.originalname,
      filePath: file.filename,
      mimeType: realMime,
      size: file.size,
      fileHash: hash,
      version: (latest?.version ?? 0) + 1,
    });

    res.status(201).json({ success: true, data: document });
  } catch (err) {
    await fs.rm(file.path, { force: true }); // do not leave orphan files behind
    throw err;
  }
});

/**
 * @desc    List documents of an application
 * @route   GET /api/documents/application/:applicationId
 * @access  Private (Applicant: own, Officer/Admin: any)
 */
const listDocuments = asyncHandler(async (req, res) => {
  const application = await loadApplicationForView(req.user, req.params.applicationId);
  const documents = await Document.find({ applicationId: application._id })
    .sort({ type: 1, version: -1 })
    .select("-extracted -confidence -aiNotes");
  res.status(200).json({ success: true, data: documents });
});

/**
 * @desc    Download a document
 * @route   GET /api/documents/download/:documentId
 * @access  Private (Applicant: own, Officer/Admin: any)
 */
const downloadDocument = asyncHandler(async (req, res) => {
  const { documentId } = req.params;
  const document = await Document.findById(documentId);
  if (!document) {
    throw new ApiError(404, "Document not found");
  }
  // same ownership rule as the application it belongs to
  await loadApplicationForView(req.user, document.applicationId);

  const safeName = (document.originalName ?? "document").replace(/[^\w.\-]+/g, "_");
  res.sendFile(uploadedFilePath(document.filePath), {
    headers: { "Content-Type": document.mimeType, "Content-Disposition": `inline; filename="${safeName}"` },
  });
});

/**
 * @desc    Remove a document
 * @route   DELETE /api/documents/remove/:documentId
 * @access  Private (Applicant)
 */
const removeDocument = asyncHandler(async (req, res) => {
  const { documentId } = req.params;
  const document = await Document.findById(documentId);
  if (!document) {
    throw new ApiError(404, "Document not found");
  }
  const application = await loadOwnedApplication(req.user, document.applicationId);
  if (!EDITABLE_STATUSES.includes(application.status)) {
    throw new ApiError(409, `Documents cannot be changed while ${application.status}`);
  }

  // Remove the file first (force: no error if it is already gone), then the record
  await fs.rm(uploadedFilePath(document.filePath), { force: true });
  await Document.findByIdAndDelete(documentId);

  // if the current version was removed, the previous one becomes current again
  if (document.isCurrent) {
    const previous = await Document.findOne({ applicationId: document.applicationId, type: document.type }).sort({ version: -1 });
    if (previous) await Document.updateOne({ _id: previous._id }, { isCurrent: true });
  }
  await auditLog({ actorId: req.user._id, action: "DOCUMENT_DELETED", entity: "Document", entityId: document._id, before: { type: document.type, version: document.version } });
  res.status(200).json({ success: true, message: "Document removed" });
});

export { uploadDocument, listDocuments, downloadDocument, removeDocument };
