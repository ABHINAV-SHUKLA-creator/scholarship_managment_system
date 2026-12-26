import "./env.setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { STATUS } from "../src/config/constants.js";
import { canTransition, transition, ALLOWED_TRANSITIONS } from "../src/services/workflow/statusMachine.js";

mongoose.set("bufferCommands", false); // audit/notification writes fail fast (they only log) instead of waiting for a DB

const fakeApp = (status) => ({ status, statusHistory: [], saves: 0, applicantId: new mongoose.Types.ObjectId(), _id: new mongoose.Types.ObjectId(),
  async save() { this.saves++; } });

test("happy path and the deficiency loop are allowed", () => {
  const path = ["Draft", "Submitted", "UnderVerification", "Verified", "Shortlisted", "Selected"];
  for (let i = 0; i < path.length - 1; i++) assert.ok(canTransition(path[i], path[i + 1]), `${path[i]} -> ${path[i + 1]}`);
  assert.ok(canTransition("UnderVerification", "DeficiencyRaised"));
  assert.ok(canTransition("DeficiencyRaised", "Resubmitted"));
  assert.ok(canTransition("Resubmitted", "UnderVerification"));
});

test("NeedsReview is no longer a dead end", () => {
  assert.ok(canTransition("UnderVerification", "NeedsReview"));
  for (const to of ["Verified", "DeficiencyRaised", "Rejected"]) assert.ok(canTransition("NeedsReview", to), to);
});

test("illegal jumps and final states are blocked", () => {
  assert.equal(canTransition("Draft", "Selected"), false);
  assert.equal(canTransition("Selected", "Rejected"), false);
  assert.equal(canTransition("Rejected", "Verified"), false);
});

test("every status has an entry", () => {
  for (const s of Object.values(STATUS)) assert.ok(s in ALLOWED_TRANSITIONS, s);
});

test("transition(): changes status, writes ONE history entry, saves ONCE", async () => {
  const app = fakeApp("Draft");
  const user = { _id: new mongoose.Types.ObjectId() };
  await transition(app, "Submitted", user, "Submitted by applicant");
  assert.equal(app.status, "Submitted");
  assert.equal(app.saves, 1);
  assert.deepEqual({ from: app.statusHistory[0].from, to: app.statusHistory[0].to, by: app.statusHistory[0].by, reason: app.statusHistory[0].reason },
    { from: "Draft", to: "Submitted", by: user._id, reason: "Submitted by applicant" });
});

test("transition(): illegal move throws a 409 ApiError and changes nothing", async () => {
  const app = fakeApp("Draft");
  await assert.rejects(() => transition(app, "Selected"), (e) => e.statusCode === 409);
  assert.equal(app.status, "Draft");
  assert.equal(app.saves, 0);
});

test("transition(): the system (no actor) is allowed", async () => {
  const app = fakeApp("Submitted");
  await transition(app, "UnderVerification");
  assert.equal(app.statusHistory[0].by, null);
});
