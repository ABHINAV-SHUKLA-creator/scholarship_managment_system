import { Router } from "express";
import {
  createDraft, updateDraft, submitApplication, resubmitApplication,
  getMyApplications, getApplicationById, listApplications,
} from "../controllers/applicationController.js";
import { protect } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { draftSchema, listApplicationsQuery } from "../validators/applicationValidator.js";
import { ROLE } from "../config/constants.js";

const router = Router();
router.use(protect); // fine here: this router is mounted on its own prefix

router.post("/draft", authorize(ROLE.APPLICANT), createDraft);
router.put("/draft/:applicationId", authorize(ROLE.APPLICANT), validate(draftSchema), updateDraft);
router.post("/submit/:applicationId", authorize(ROLE.APPLICANT), submitApplication);
router.post("/resubmit/:applicationId", authorize(ROLE.APPLICANT), resubmitApplication);
router.get("/mine", authorize(ROLE.APPLICANT), getMyApplications); // must stay above "/:applicationId"
router.get("/",authorize(ROLE.OFFICER, ROLE.ADMIN) , validate(listApplicationsQuery, "query"), listApplications);
router.get("/:applicationId", getApplicationById);

export default router;
