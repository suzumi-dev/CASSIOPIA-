const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export async function askGuide(message, language) {
  const res = await fetch(`${API}/ai/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, language }),   // "en" | "am" | "om"
  });
  if (!res.ok) throw new Error("The guide is not available right now.");
  return res.json();                               // { reply, show_emergency }
}
const { reply, show_emergency } = await askGuide(text, lang);
addMessage("guide", reply);
if (show_emergency) showEmergencyButton();   // make the emergency button prominent