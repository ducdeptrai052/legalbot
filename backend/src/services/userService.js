const bcrypt = require("bcryptjs");
const { createUser, findUserByEmail } = require("../model/userModel");
const { issueToken } = require("./authService");

async function registerUser({ email, password, name, role }) {
  if (!email || !password) {
    const error = new Error("Email and password are required");
    error.status = 400;
    throw error;
  }
  const existing = await findUserByEmail(email);
  if (existing) {
    const error = new Error("User already exists");
    error.status = 409;
    throw error;
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await createUser({ email, passwordHash, name, role });
  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

async function loginUser({ email, password }) {
  if (!email || !password) {
    const error = new Error("Email and password are required");
    error.status = 400;
    throw error;
  }
  const user = await findUserByEmail(email);
  if (!user) {
    const error = new Error("Invalid credentials");
    error.status = 401;
    throw error;
  }
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    const error = new Error("Invalid credentials");
    error.status = 401;
    throw error;
  }
  const token = issueToken({ email: user.email, name: user.name, role: user.role });
  return { token, user: { id: user.id, email: user.email, name: user.name, role: user.role } };
}

module.exports = {
  registerUser,
  loginUser,
};
