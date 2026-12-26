import { Router } from "express";
import { raiseDeficiency, listDeficienciesForApplication, resolveDeficiency } from "../controllers/deficiencyController.js";
import { protect } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { raiseDeficiencySchema } from "../validators/deficiencyValidator.js";

const router = Router();
router.use(protect);

router.post("/raise", authorize("officer", "admin"), validate(raiseDeficiencySchema), raiseDeficiency);
router.get("/application/:applicationId", listDeficienciesForApplication);
router.patch("/:deficiencyId/resolve", authorize("officer", "admin"), resolveDeficiency);

export default router;
