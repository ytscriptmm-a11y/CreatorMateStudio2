import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

export class GeminiService {
  private ai: GoogleGenAI;

  constructor(apiKey: string) {
    if (!apiKey) throw new Error("API Key is missing");
    this.ai = new GoogleGenAI({ apiKey });
  }

  async generateContent(prompt: string, model: string = "gemini-3-flash-preview"): Promise<string> {
    try {
      const response: GenerateContentResponse = await this.ai.models.generateContent({
        model: model,
        contents: prompt,
      });
      return response.text || "";
    } catch (error) {
      console.error("Gemini Content Error:", error);
      throw error;
    }
  }

  async generateContentWithMedia(prompt: string, mediaPart: { inlineData: { data: string, mimeType: string } }): Promise<string> {
    try {
      const response: GenerateContentResponse = await this.ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: {
          role: "user",
          parts: [
            mediaPart,
            { text: prompt }
          ]
        }
      });
      return response.text || "";
    } catch (error) {
      console.error("Gemini Media Error:", error);
      throw error;
    }
  }

  async generateTTS(text: string, voiceName: string, speed: number = 1.0): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: {
          parts: [{ text }]
        },
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName }
            }
          }
        }
      });
      
      const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!audioData) throw new Error("No audio data generated");
      return audioData;
    } catch (error) {
      console.error("Gemini TTS Error:", error);
      throw error;
    }
  }

  async generateImage(prompt: string, count: number, aspectRatio: string, refImages: string[] = []): Promise<string[]> {
    try {
      const response = await this.ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: {
          numberOfImages: count,
          aspectRatio: aspectRatio as any,
        }
      });

      if (response.generatedImages) {
        return response.generatedImages.map(img => `data:${img.image.mimeType};base64,${img.image.imageBytes}`);
      }
      return [];
    } catch (error) {
       console.error("Gemini Image Error (Fallback):", error);
       throw new Error("Image generation failed or not available for this key.");
    }
  }

  async generateMovieScript(videoPart: { inlineData: { data: string, mimeType: string } }, prompt: string): Promise<string> {
    return this.generateContentWithMedia(prompt, videoPart);
  }
}

export const getContentPrompt = (type: string, title: string, duration: string, tone: string, custom: string) => {
  return `Write a ${tone} ${type} about "${title}".
  Duration/Length: ${duration}.
  
  Instructions:
  ${custom}
  
  Format: Markdown. Language: Myanmar (Burmese) unless specified otherwise.`;
};

export const getTranslatePrompt = (lang: string, text: string, isSrt: boolean) => {
  return `Translate the following text to ${lang}.
  ${isSrt ? 'Format: SRT Subtitles (Keep timestamps exactly as they are, translate only text)' : 'Format: Plain Text'}
  
  Text:
  ${text}`;
};