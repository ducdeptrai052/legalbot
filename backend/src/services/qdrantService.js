const axios = require("axios");

const QDRANT_URL = process.env.QDRANT_URL || "http://qdrant:6333";
const QDRANT_COLLECTION = process.env.QDRANT_COLLECTION || "legalbot_contracts";
const VECTOR_SIZE = parseInt(process.env.QDRANT_VECTOR_SIZE || "1536", 10);

function buildHeaders() {
  const headers = { "Content-Type": "application/json" };
  if (process.env.QDRANT_API_KEY) {
    headers["api-key"] = process.env.QDRANT_API_KEY;
  }
  return headers;
}

async function ensureCollection() {
  const payload = {
    vectors: {
      size: VECTOR_SIZE,
      distance: "Cosine",
    },
    on_disk_payload: true,
  };

  try {
    await axios.put(`${QDRANT_URL}/collections/${QDRANT_COLLECTION}`, payload, {
      headers: buildHeaders(),
    });
  } catch (error) {
    const detail = error.response?.data?.status?.error || error.message;
    throw new Error(`Failed to ensure Qdrant collection: ${detail}`);
  }
}

async function upsertVector({ id, vector, payload }) {
  if (!id || !vector || !payload) {
    const error = new Error("Invalid vector payload for Qdrant");
    error.status = 400;
    throw error;
  }

  await ensureCollection();

  const body = {
    points: [
      {
        id,
        vector,
        payload,
      },
    ],
  };

  try {
    await axios.put(`${QDRANT_URL}/collections/${QDRANT_COLLECTION}/points`, body, {
      headers: buildHeaders(),
    });
  } catch (error) {
    const detail = error.response?.data?.status?.error || error.message;
    throw new Error(`Failed to upsert vector: ${detail}`);
  }
}

async function searchSimilar(vector, filter, limit = 5) {
  await ensureCollection();

  const body = {
    vector,
    limit,
    with_payload: true,
    filter,
    score_threshold: 0.5,
  };

  try {
    const response = await axios.post(
      `${QDRANT_URL}/collections/${QDRANT_COLLECTION}/points/search`,
      body,
      { headers: buildHeaders() }
    );

    return response.data?.result || [];
  } catch (error) {
    const detail = error.response?.data?.status?.error || error.message;
    throw new Error(`Failed to search Qdrant: ${detail}`);
  }
}

module.exports = {
  upsertVector,
  searchSimilar,
};
