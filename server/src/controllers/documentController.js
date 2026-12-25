import asyncHandler from "express-async-handler";
import Document from "../models/documentModel.js";
import ApiError from "../utils/ApiError.js";
import fs from "fs";
import path from "path";
import crypto from "crypto";

/**
 * @desc    Upload a document
 * @route   POST /api/documents/upload
 * @access  Private (Applicant)
 */
const uploadDocument = asyncHandler(async (req, res) => {
  const { userId } = req.user;
  const { applicationId, type } = req.body;
  const file = req.file;

  if (!file) {
    throw new ApiError(400, "No file uploaded");
  }

  // Compute the hash of the file
  const fileBuffer = fs.readFileSync(file.path);
  const hash = crypto.createHash("sha256").update(fileBuffer).digest("hex");

  // Save the document record
  const document = await Document.create({
    user: userId,
    application: applicationId,
    type,
    name: file.originalname,
    path: file.path,
    size: file.size,
    hash,
  });

  res.status(201).json({ success: true, data: document });
});

/**
 * @desc    Download a document
 * @route   GET /api/documents/download/:documentId
 * @access  Private (Applicant)
 */
const downloadDocument = asyncHandler(async (req, res) => {
  const { userId } = req.user;
  const { documentId } = req.params;
  const document = await Document.findOne({ _id: documentId, user: userId });
  if (!document) {
    throw new ApiError(404, "Document not found");
  }
  // Stream the file
  res.download(document.path);
});

/**
 * @desc    Remove a document
 * @route   DELETE /api/documents/remove/:documentId
 * @access  Private (Applicant)
 */
const removeDocument = asyncHandler(async (req, res) => {
  const { userId } = req.user;
  const { documentId } = req.params;
  const document = await Document.findOne({ _id: documentId, user: userId });
  if (!document) {
    throw new ApiError(404, "Document not found");
  }
  // Remove the document
  await Document.findByIdAndDelete(documentId);
  // Remove the file from the filesystem
  fs.unlinkSync(document.path);
  res.status(200).json({ success: true, message: "Document removed" });
});

export { uploadDocument, downloadDocument, removeDocument };
