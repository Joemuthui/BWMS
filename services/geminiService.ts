
import { GoogleGenAI, Type } from "@google/genai";

// Always use named parameter for apiKey and use process.env.GEMINI_API_KEY directly
// Fallback for different environments (Vite vs Node vs Platform)
const apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY || (process as any).env?.GEMINI_API_KEY || (process as any).env?.API_KEY;
const ai = new GoogleGenAI({ apiKey });

export const getBusinessInsights = async (data: any) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze the following beauty business data and provide 3 strategic insights for growth, staffing, or inventory: ${JSON.stringify(data)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            insights: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  priority: { type: Type.STRING, enum: ["High", "Medium", "Low"] }
                },
                required: ["title", "description", "priority"]
              }
            }
          },
          required: ["insights"]
        }
      }
    });

    // response.text is a property, not a method
    return JSON.parse(response.text || '{"insights": []}');
  } catch (error) {
    console.error("Gemini Insights Error:", error);
    return { insights: [] };
  }
};

export const generateMarketingCampaign = async (context: any) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Create a creative marketing campaign for a wellness business based on this context: ${JSON.stringify(context)}. Include a catchy title, a persuasive SMS/Email body, and a recommended target customer segment.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            content: { type: Type.STRING },
            targetSegment: { type: Type.STRING },
            estimatedReach: { type: Type.NUMBER },
            conversionGoal: { type: Type.STRING }
          },
          required: ["title", "content", "targetSegment"]
        }
      }
    });
    // response.text is a property, not a method
    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error("Gemini Campaign Error:", error);
    return null;
  }
};
