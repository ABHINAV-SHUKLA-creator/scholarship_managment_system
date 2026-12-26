import mongoose from "mongoose";
import { connect } from "../src/config/db.js";
import { User } from "../src/models/User.js";

// DEMO accounts only: change these passwords for anything that is not a local demo
const USERS = [
  { username: "admin", email: "admin@example.com", password: "Admin@12345", role: "admin" },
  { username: "officer", email: "officer@example.com", password: "Officer@12345", role: "officer" },
  { username: "applicant", email: "applicant@example.com", password: "Applicant@12345", role: "applicant" },
];

await connect();
for (const u of USERS) {
  if (await User.exists({ email: u.email })) {
    console.log(`exists  ${u.email}`);
    continue;
  }
  await User.create(u); // the pre-save hook hashes the password
  console.log(`created ${u.email} (${u.role})`);
}
await mongoose.connection.close();
