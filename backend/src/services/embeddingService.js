const axios = require("axios");

const OPENAI_EMBEDDING_MODEL = process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small";
const OPENAI_URL = "https://api.openai.com/v1/embeddings";

async function embedText(text) {
  if (!text) {
    const error = new Error("Text is required for embedding");
    error.status = 400;
    throw error;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is missing");
  }

  try {
    const response = await axios.post(
      OPENAI_URL,
      {
        model: OPENAI_EMBEDDING_MODEL,
        input: text,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      }
    );

    const [embedding] = response.data.data;
    return embedding.embedding;
  } catch (error) {
    const detail = error.response?.data?.error?.message || error.message;
    throw new Error(`Embedding request failed: ${detail}`);
  }
}

module.exports = {
  embedText,
};
