import { schemeConfig } from "../../config/scheme.js";
import { SEVERITY } from "../../config/constants.js";

const thresholds = schemeConfig.thresholds;

const normalizeText = (value) =>
  String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const levenshteinDistance = (a, b) => {
  const dp = Array.from(
    { length: a.length + 1 },
    () => Array(b.length + 1).fill(0)
  );

  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;

      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }

  return dp[a.length][b.length];
};

const calculateNameSimilarity = (first, second) => {
  const a = normalizeText(first);
  const b = normalizeText(second);

  if (!a || !b) return null;
  if (a === b) return 1;

  const distance = levenshteinDistance(a, b);

  return 1 - distance / Math.max(a.length, b.length);
};

const getConfidence = (document, field) => {
  const confidence = document.confidence;

  if (typeof confidence === "number") return confidence;

  return confidence?.[field] ?? null;
};

const validateCrossDocuments = (application, documents = []) => {
  const checks = [];
  const flags = [];

  const addCheck = ({
    code,
    passed,
    detail,
    documentType,
    severity = SEVERITY.REVIEW,
  }) => {
    checks.push({
      code,
      passed,
      detail,
      documentType,
    });

    if (!passed) {
      flags.push({
        code,
        severity,
        message: detail,
        documentType,
      });
    }
  };

  const currentDocuments = documents.filter(
    (document) => document.isCurrent !== false
  );

  const findDocument = (type) =>
    currentDocuments.find((document) => document.type === type);

    const checkConfidence = (document, field) => {
    const confidence = getConfidence(document, field);

    // Native PDF text extraction does not produce OCR confidence.
    if (
      document.mimeType === "application/pdf" &&
      confidence === null
    ) {
      return true;
    }

    if (
      typeof confidence !== "number" ||
      !Number.isFinite(confidence) ||
      confidence < thresholds.minConfidence
    ) {
      addCheck({
        code: `LOW_CONFIDENCE_${document.type.toUpperCase()}_${field.toUpperCase()}`,
        passed: false,
        detail: `The extracted ${field} value from ${document.type} is missing or has insufficient confidence. Manual review is required.`,
        documentType: document.type,
      });

      return false;
    }

    return true;
  };


  // 1. Applicant name: compare application with marksheet.
  const marksheet = findDocument("marksheet");

  if (marksheet) {
    const extractedName = marksheet.extracted?.name;

    if (extractedName && application.personalDetails) {
      if (checkConfidence(marksheet, "name")) {
        const declaredName = [
          application.personalDetails.firstName,
          application.personalDetails.lastName,
        ].filter(Boolean).join(" ");

        const similarity = calculateNameSimilarity(
          declaredName,
          extractedName
        );

        addCheck({
          code: "NAME_MISMATCH",
          passed: similarity >= thresholds.nameMatch,
          detail: similarity >= thresholds.nameMatch
            ? "Applicant name is sufficiently consistent with the marksheet."
            : "Applicant name differs from the name extracted from the marksheet. Manual review is required.",
          documentType: "marksheet",
        });
      }
    } else {
      addCheck({
        code: "NAME_NOT_EXTRACTED",
        passed: false,
        detail: "Applicant name could not be compared because the required information is missing.",
        documentType: "marksheet",
      });
    }
  }

  // 2. Family income: compare declared income with income certificate.
  const incomeCertificate = findDocument("income_certificate");

  if (incomeCertificate) {
    const extractedIncome = incomeCertificate.extracted?.income;
    const declaredIncome = application.income;

    if (
      typeof extractedIncome === "number" &&
      Number.isFinite(extractedIncome) &&
      typeof declaredIncome === "number" &&
      Number.isFinite(declaredIncome)
    ) {
      if (checkConfidence(incomeCertificate, "income")) {
        const difference = Math.abs(
          declaredIncome - extractedIncome
        );

        const tolerance =
          Math.abs(extractedIncome) * thresholds.incomeTolerance;

        addCheck({
          code: "INCOME_MISMATCH",
          passed: difference <= tolerance,
          detail: difference <= tolerance
            ? "Declared income is consistent with the income certificate."
            : "Declared income differs from the income certificate beyond the configured tolerance.",
          documentType: "income_certificate",
        });
      }
    } else {
      addCheck({
        code: "INCOME_NOT_EXTRACTED",
        passed: false,
        detail: "Income information could not be compared because a valid value is missing.",
        documentType: "income_certificate",
      });
    }
  }

  // 3. Academic marks: compare declared marks with marksheet.
  if (marksheet) {
    const extractedMarks = marksheet.extracted?.marks;
    const declaredMarks = application.academicDetails?.marks;

    if (
      typeof extractedMarks === "number" &&
      Number.isFinite(extractedMarks) &&
      typeof declaredMarks === "number" &&
      Number.isFinite(declaredMarks)
    ) {
      if (checkConfidence(marksheet, "marks")) {
        const difference = Math.abs(
          declaredMarks - extractedMarks
        );

        addCheck({
          code: "MARKS_MISMATCH",
          passed: difference <= thresholds.marksTolerance,
          detail: difference <= thresholds.marksTolerance
            ? "Declared marks are consistent with the marksheet."
            : "Declared marks differ from the marksheet beyond the configured tolerance.",
          documentType: "marksheet",
        });
      }
    } else {
      addCheck({
        code: "MARKS_NOT_EXTRACTED",
        passed: false,
        detail: "Academic marks could not be compared because a valid value is missing.",
        documentType: "marksheet",
      });
    }
  }

  // 4. Document readability.
  for (const document of currentDocuments) {
    if (document.legible === false) {
      addCheck({
        code: `DOCUMENT_UNREADABLE_${document.type.toUpperCase()}`,
        passed: false,
        detail: `${document.type} is marked as unreadable.`,
        documentType: document.type,
      });
    }
  }

  return {
    passed: flags.length === 0,
    checks,
    flags,
  };
};

export { validateCrossDocuments };
