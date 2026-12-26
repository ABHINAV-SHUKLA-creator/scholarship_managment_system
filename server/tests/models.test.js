import "./env.setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { Application } from "../src/models/Application.js";
import { Document } from "../src/models/Document.js";
import { Deficiency } from "../src/models/Deficiency.js";
import { Notification } from "../src/models/Notification.js";
import { VerificationReport } from "../src/models/VerificationReport.js";
import { AuditLog } from "../src/models/AuditLog.js";
import { User } from "../src/models/User.js";

const id = () => new mongoose.Types.ObjectId();

test("an EMPTY draft application is valid (drafts must be saveable)", () => {
  const app = new Application({ applicantId: id(), cycleYear: 2026, statusHistory: [{ from: null, to: "Draft" }] });
  assert.equal(app.validateSync(), undefined);
  assert.equal(app.status, "Draft");
});

test("status history entries from the status machine are valid", () => {
  const app = new Application({ applicantId: id(), cycleYear: 2026 });
  app.statusHistory.push({ from: "Draft", to: "Submitted", by: null, reason: "x", at: new Date() });
  assert.equal(app.validateSync(), undefined);
});

test("an unknown status is rejected", () => {
  const app = new Application({ applicantId: id(), cycleYear: 2026, status: "under_review" });
  assert.ok(app.validateSync().errors.status);
});

test("marks outside 0..100 are rejected", () => {
  const app = new Application({ applicantId: id(), cycleYear: 2026, academicDetails: { marks: 150 } });
  assert.ok(app.validateSync().errors["academicDetails.marks"]);
});

test("document: current by default, per-field confidence allowed, wrong type rejected", () => {
  const ok = new Document({ applicationId: id(), type: "caste_certificate", filePath: "a.pdf", fileHash: "h", mimeType: "application/pdf",
    extracted: { name: "A" }, confidence: { name: 0.9 } });
  assert.equal(ok.validateSync(), undefined);
  assert.equal(ok.isCurrent, true);
  assert.ok(new Document({ applicationId: id(), type: "address", filePath: "a", fileHash: "h", mimeType: "x" }).validateSync().errors.type);
});

test("deficiency: status defaults to open and an AI deficiency needs no raisedBy", () => {
  const d = new Deficiency({ applicationId: id(), type: "MISSING_DOCUMENT", message: "Upload it", source: "ai" });
  assert.equal(d.validateSync(), undefined);
  assert.equal(d.status, "open");
});

test("notification: channel defaults to in_app", () => {
  const n = new Notification({ userId: id(), title: "t", body: "b" });
  assert.equal(n.validateSync(), undefined);
  assert.equal(n.channel, "in_app");
});

test("verification report: a 'missing document' flag needs no document id", () => {
  const r = new VerificationReport({ applicationId: id(), recommendation: "deficiency",
    flags: [{ code: "MISSING_DOCUMENT", severity: "blocking", message: "m", documentType: "marksheet" }] });
  assert.equal(r.validateSync(), undefined);
});

test("audit log: system actions (no actor, no entity id) are valid", () => {
  assert.equal(new AuditLog({ action: "RANKING_RUN", entity: "Selection" }).validateSync(), undefined);
});

test("user: password shorter than 8 is rejected, token carries sub + role", () => {
  assert.ok(new User({ username: "abc", email: "a@b.co", password: "short" }).validateSync().errors.password);
  const u = new User({ username: "abc", email: "a@b.co", password: "longenough1", role: "officer" });
  const payload = jwt.verify(u.generateAccessToken(), process.env.ACCESS_SECRET_TOKEN);
  assert.equal(payload.sub, String(u._id));
  assert.equal(payload.role, "officer");
  const refresh = jwt.verify(u.generateRefreshToken(), process.env.REFRESH_SECRET_TOKEN);
  assert.equal(refresh.sub, String(u._id));
});
