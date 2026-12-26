import { Router } from "express";
import { uploadDocument, listDocuments, downloadDocument, removeDocument } from "../controllers/documentController.js";
import { protect } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { upload } from "../middleware/upload.js";
import { uploadBodySchema } from "../validators/documentValidator.js";

const router = Router();
router.use(protect);

// multer must run BEFORE validate: it is what fills req.body for multipart forms
router.post("/upload", authorize("applicant"), upload.single("file"), validate(uploadBodySchema), uploadDocument);
router.get("/application/:applicationId", listDocuments);
router.get("/download/:documentId", downloadDocument);
router.delete("/remove/:documentId", authorize("applicant"), removeDocument);

export default router;
