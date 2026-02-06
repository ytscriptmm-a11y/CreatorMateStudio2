import { GoogleGenAI } from "@google/genai";
import { ContentFormData } from "../types";

export const generateCreativeContent = async (
  formData: ContentFormData, 
  apiKey: string
): Promise<string> => {
  if (!apiKey) {
    throw new Error("API Key is missing. Please check your settings.");
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `
    You are a professional content creator helper.
    Please write content based on the following details:
    
    Topic/Title: ${formData.title}
    Content Type: ${formData.type}
    Tone: ${formData.tone}
    Length/Duration: ${formData.duration}
    
    Specific Instructions: ${formData.instructions}
    
    Please output the content in Markdown format. 
    If the requested language is Burmese, please ensure valid Unicode Burmese text.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-latest',
      contents: prompt,
    });

    return response.text || "No content generated.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to generate content. Please check your API key or internet connection.");
  }
};