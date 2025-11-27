const health = (req, res) => {
  res.json({
    status: "ok",
    service: "legalbot-api",
    timestamp: new Date().toISOString(),
  });
};

module.exports = {
  health,
};
