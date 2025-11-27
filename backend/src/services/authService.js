const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");

function issueToken({ email, name, role }) {
  if (!email) {
    const error = new Error("Email is required");
    error.status = 400;
    throw error;
  }
  const payload = {
    sub: uuidv4(),
    email,
    name: name || "agent",
    role: role || "agent",
  };
  const token = jwt.sign(payload, process.env.JWT_SECRET || "dev-secret", {
    expiresIn: "12h",
  });
  return { token, payload };
}

module.exports = {
  issueToken,
};
