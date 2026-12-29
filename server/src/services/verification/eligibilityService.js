import { schemeConfig } from "../../config/scheme.js";
import { SEVERITY } from "../../config/constants.js";

const checkEligibility = (application) => {
  const rules = schemeConfig.eligibility;

  const checks = [];
  const flags = [];

  const addCheck = (criterion, passed, detail) => {
    checks.push({
      criterion,
      passed,
      detail,
    });

    if (!passed) {
      flags.push({
        code: `ELIGIBILITY_${criterion.toUpperCase()}`,
        severity: SEVERITY.BLOCKING,
        message: detail,
      });
    }
  };

  // 1. Category verification
  const category = application.categoryDetails?.category;

  addCheck(
    "category",
    rules.allowedCategories.includes(category),
    rules.allowedCategories.includes(category)
      ? "Applicant belongs to an eligible category."
      : "Applicant category does not meet the configured eligibility criteria."
  );

  // 2. Programme verification
  const programme = application.academicDetails?.programme;

  addCheck(
    "programme",
    rules.allowedProgrammes.includes(programme),
    rules.allowedProgrammes.includes(programme)
      ? "Programme meets the configured eligibility criteria."
      : "Programme does not meet the configured eligibility criteria."
  );

  // 3. Family income verification
  const income = application.income;

  const incomeValid =
    Number.isFinite(income) &&
    income >= 0 &&
    income <= rules.maxFamilyIncome;

  addCheck(
    "income",
    incomeValid,
    incomeValid
      ? "Reported family income is within the configured limit."
      : "Reported family income exceeds the configured limit or is invalid."
  );

  // 4. Academic marks verification
  const marks = application.academicDetails?.marks;

  const marksValid =
    Number.isFinite(marks) &&
    marks >= rules.minPercentage &&
    marks <= 100;

  addCheck(
    "marks",
    marksValid,
    marksValid
      ? "Academic marks meet the configured minimum requirement."
      : "Academic marks do not meet the configured minimum requirement or are invalid."
  );

  const eligible = checks.every((check) => check.passed);

  return {
    eligible,
    checks,
    flags,
  };
};

export { checkEligibility };
