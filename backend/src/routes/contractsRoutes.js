const express = require("express");
const { ingest, activeContract } = require("../controllers/contractsController");
const { authenticate } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/clauses", authenticate, ingest);
router.get("/active/:customerId", authenticate, activeContract);

module.exports = router;
