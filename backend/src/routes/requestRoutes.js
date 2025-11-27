const express = require("express");
const { analyze } = require("../controllers/requestController");
const { authenticate } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/analyze", authenticate, analyze);

module.exports = router;
