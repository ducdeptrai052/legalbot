require("dotenv").config();
const app = require("./app");
const { initSchema } = require("./model/schema");

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await initSchema();
    app.listen(PORT, () => {
      // eslint-disable-next-line no-console
      console.log(`LegalBot API listening on port ${PORT}`);
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to start server", error);
    process.exit(1);
  }
}

start();
