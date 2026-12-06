"use strict";
const OpenAI = require("openai");

const PROVIDER = (process.env.AI_PROVIDER || "gemini").toLowerCase();

let client, MODEL;
if (PROVIDER === "nvidia") {
  client = new OpenAI({
    apiKey: process.env.NVIDIA_API_KEY,
    baseURL: "https://integrate.api.nvidia.com/v1",
  });
  MODEL = process.env.NVIDIA_MODEL || "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning";
} else if (PROVIDER === "gemini") {
  client = new OpenAI({
    apiKey: process.env.GEMINI_API_KEY,
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
  });
  MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
} else {
  client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  MODEL = "gpt-4o";
}
console.log(`AI provider: ${PROVIDER}, model: ${MODEL}`);

async function analyzeImage(imageBuffer, mimeType, prompt) {
  const dataUrl = `data:${mimeType};base64,${imageBuffer.toString("base64")}`;
  const response = await client.chat.completions.create({
    model: MODEL,
    max_tokens: 2048,
    messages: [{ role: "user", content: [
      { type: "image_url", image_url: { url: dataUrl } },
      { type: "text", text: prompt }
    ]}],
  });
  const text = response.choices?.[0]?.message?.content?.trim();
  if (!text) {
    console.warn("⚠️ Empty content, finish_reason:", response.choices?.[0]?.finish_reason);
    return "I couldn't describe that. Please try again.";
  }
  return text;
}

async function describeScene(buf, mime) {
  return analyzeImage(buf, mime, "Describe this scene in 2-3 clear sentences for a visually impaired user.");
}
async function readText(buf, mime) {
  return analyzeImage(buf, mime, "Extract and read all visible text from this image.");
}
async function describePerson(buf, mime) {
  return analyzeImage(buf, mime, "Describe any people visible in this image for a visually impaired user.");
}
async function fullAnalysis(buf, mime) {
  return analyzeImage(buf, mime, "Give a comprehensive description of this image including scene, people, objects, and any text.");
}

module.exports = { analyzeImage, describeScene, readText, describePerson, fullAnalysis };
