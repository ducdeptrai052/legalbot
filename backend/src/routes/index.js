const express = require("express");
const healthRoutes = require("./healthRoutes");
const authRoutes = require("./authRoutes");
const contractsRoutes = require("./contractsRoutes");
const requestRoutes = require("./requestRoutes");

const router = express.Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/contracts", contractsRoutes);
router.use("/requests", requestRoutes);

module.exports = router;
