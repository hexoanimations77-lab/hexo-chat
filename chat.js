exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }
  try {
    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return { statusCode: 500, body: JSON.stringify({ error: "API key is not configured yet. Add DEEPSEEK_API_KEY in Netlify environment variables." }) };
    }
    const body = JSON.parse(event.body || "{}");
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return { statusCode: 400, body: JSON.stringify({ error: "Please send a message." }) };
    }
    const messages = body.messages
      .filter(m => ["user", "assistant"].includes(m.role) && typeof m.content === "string")
      .slice(-20);
    const upstream = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "system", content: "You are Hexo Chat, a helpful, friendly AI assistant. Answer clearly and respectfully. You can respond in Hindi, Hinglish, or English depending on the user." },
          ...messages
        ],
        stream: false
      })
    });
    const result = await upstream.json();
    if (!upstream.ok) {
      return { statusCode: upstream.status, body: JSON.stringify({ error: result.error?.message || "DeepSeek API request failed." }) };
    }
    const reply = result.choices?.[0]?.message?.content;
    if (!reply) throw new Error("No reply was returned by the AI.");
    return { statusCode: 200, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reply }) };
  } catch (error) {
    return { statusCode: 500, body: JSON.stringify({ error: error.message || "Server error." }) };
  }
};