const { issueToken } = require("../services/authService");
const { registerUser, loginUser } = require("../services/userService");

async function login(req, res, next) {
  try {
    // If password provided, use DB-backed login; otherwise issue token for quick dev.
    const { email, password, name, role } = req.body;
    if (password) {
      const result = await loginUser({ email, password });
      return res.json(result);
    }
    const result = issueToken({ email, name, role });
    return res.json({ token: result.token, user: result.payload });
  } catch (error) {
    return next(error);
  }
}

async function register(req, res, next) {
  try {
    const { email, password, name, role } = req.body;
    const user = await registerUser({ email, password, name, role });
    return res.status(201).json(user);
  } catch (error) {
    return next(error);
  }
}

async function logout(req, res, next) {
  try {
    // Stateless JWT: client should discard token; we respond for symmetry/logging.
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  login,
  register,
  logout,
};
