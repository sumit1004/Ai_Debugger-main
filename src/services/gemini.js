const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const MODEL = "gemini-2.5-flash";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${GEMINI_API_KEY}`;

export async function queryGemini(chatHistory) {
  if (!GEMINI_API_KEY) {
    throw new Error("Missing Gemini API key. Set VITE_GEMINI_API_KEY in .env.");
  }

  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: chatHistory,
      systemInstruction: {
        role: "system",
        parts: [
          {
            text: "You are an expert AI debugger assistant. Explain errors clearly and provide corrected code in Markdown code blocks when helpful."
          }
        ]
      }
    })
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || "Gemini API request failed.");
  }

  return data.candidates?.[0]?.content?.parts?.[0]?.text || "No response text returned.";
}
