import "./env.setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import supertest from "supertest";
import jwt from "jsonwebtoken";
import { draftSchema, completeSchema } from "../src/validators/applicationValidator.js";

const { default: app } = await import("../src/app.js");
const api = supertest(app);

test("health", async () => assert.equal((await api.get("/health")).status, 200));

test("unknown route is a JSON 404", async () => {
  const r = await api.get("/api/nope");
  assert.equal(r.status, 404);
  assert.equal(r.body.success, false);
});

test("every protected route says 401 without a token", async () => {
  const calls = [
    ["get", "/api/auth/me"], ["get", "/api/applications/mine"], ["get", "/api/applications"], ["post", "/api/applications/draft"],
    ["post", "/api/documents/upload"], ["get", "/api/notifications"], ["post", "/api/deficiencies/raise"],
  ];
  for (const [m, url] of calls) assert.equal((await api[m](url)).status, 401, `${m} ${url}`);
});

test("a garbage token and a token signed with the wrong secret are rejected", async () => {
  assert.equal((await api.get("/api/auth/me").set("Authorization", "Bearer abc.def.ghi")).status, 401);
  const forged = jwt.sign({ sub: "507f1f77bcf86cd799439011", role: "admin" }, "some-other-secret-0123456789");
  assert.equal((await api.get("/api/auth/me").set("Authorization", `Bearer ${forged}`)).status, 401);
});

test("register / login validate input before touching the database", async () => {
  const r = await api.post("/api/auth/register").send({ username: "x", email: "nope", password: "123" });
  assert.equal(r.status, 400);
  assert.ok(r.body.details.length >= 3);
  assert.equal((await api.post("/api/auth/login").send({})).status, 400);
});

test("draft schema strips fields an applicant must never set (mass assignment)", () => {
  const out = draftSchema.parse({ status: "Selected", score: 999, rank: 1, applicantId: "x", income: "250000",
    personalDetails: { firstName: "  Rahul ", role: "admin" } });
  assert.deepEqual(out, { income: 250000, personalDetails: { firstName: "Rahul" } });
});

test("a partial draft update does not reset booleans that were not sent", () => {
  assert.deepEqual(draftSchema.parse({ categoryDetails: { category: "ST" } }), { categoryDetails: { category: "ST" } });
});

test("completeSchema rejects an incomplete application and accepts a full one", () => {
  assert.equal(completeSchema.safeParse({}).success, false);
  const full = {
    personalDetails: { firstName: "Rahul", lastName: "Meena", dob: "1998-05-10", gender: "male", phone: "9876543210", address: "12 Main Road, Indore" },
    categoryDetails: { category: "ST", isPwD: false, isPVTG: false },
    income: 300000,
    academicDetails: { marks: 72.5, university: "DAVV", programme: "PhD", institution: "IISc Bangalore" },
  };
  assert.equal(completeSchema.safeParse(full).success, true);
  assert.equal(completeSchema.safeParse({ ...full, academicDetails: { ...full.academicDetails, marks: 120 } }).success, false);
});
