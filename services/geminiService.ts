
import { GoogleGenAI } from "@google/genai";

export const getDailyInspiration = async () => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: "أعطني نصيحة إيمانية قصيرة ومشجعة لهذا اليوم تتعلق بأهمية الذكر والمحاسبة والاجتهاد في العبادة خلال شهر رمضان المبارك.",
      config: {
        systemInstruction: "You are a wise and compassionate spiritual mentor focusing on Islamic practices, specifically tailored for the month of Ramadan. Keep your response concise, uplifting, in Arabic, and focused on the blessings of the holy month.",
      },
    });
    return response.text;
  } catch (error) {
    console.error("Error fetching inspiration:", error);
    return "رمضان فرصة لا تعوض.. لسانٌ ذاكر، وقلبٌ خاشع.";
  }
};
