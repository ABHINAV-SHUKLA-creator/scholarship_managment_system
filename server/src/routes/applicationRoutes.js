import { Router } from "express";
import {
  createDraft, updateDraft, submitApplication, resubmitApplication,
  getMyApplications, getApplicationById, listApplications,
} from "../controllers/applicationController.js";
import { protect } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { draftSchema, listApplicationsQuery } from "../validators/applicationValidator.js";

const router = Router();
router.use(protect); // fine here: this router is mounted on its own prefix

router.post("/draft", authorize("applicant"), createDraft);
router.put("/draft/:applicationId", authorize("applicant"), validate(draftSchema), updateDraft);
router.post("/submit/:applicationId", authorize("applicant"), submitApplication);
router.post("/resubmit/:applicationId", authorize("applicant"), resubmitApplication);
router.get("/mine", authorize("applicant"), getMyApplications); // must stay above "/:applicationId"
router.get("/", authorize("officer", "admin"), validate(listApplicationsQuery, "query"), listApplications);
router.get("/:applicationId", getApplicationById);

export default router;
