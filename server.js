const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
if (!OPENROUTER_API_KEY) {
  console.warn("Warning: OPENROUTER_API_KEY is missing in .env");
}

// api end point for Sikly AI assistant

app.post("/api/sikly-assistant", async (req, res) => {
  try {
    const { message, context, history } = req.body || {};
    if (!message || !String(message).trim()) {
      return res.status(400).json({ error: "Message is required." });
    }

    const systemPrompt = [
      "You are Sikly AI, a concise study assistant.",
      `Tasks: ${JSON.stringify(context?.tasks || [])}`,
      `Circled dates: ${JSON.stringify(context?.circledDates || [])}`,
      `Focus status: ${context?.focusStatus || "Idle"}`,
    ].join("\n");

    const recentHistory = Array.isArray(history) ? history.slice(-6) : [];
    const historyMessages = recentHistory
      .filter((item) => item && item.content)
      .map((item) => ({
        role: item.role === "assistant" ? "assistant" : "user",
        content: String(item.content),
      }));

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://127.0.0.1:5500",
        "X-Title": "Sikly",
      },
      body: JSON.stringify({
        model: "openrouter/free",
        messages: [
          { role: "system", content: systemPrompt },
          ...historyMessages,
          { role: "user", content: String(message) },
        ],
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "OpenRouter request failed.",
      });
    }

    const reply = data?.choices?.[0]?.message?.content ?? "";
    res.json({ reply });
  } catch (err) {
    console.error("OpenRouter API error:", err);
    res.status(500).json({ error: err?.message || "OpenRouter request failed." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Sikly backend running on :${PORT}`);
});
