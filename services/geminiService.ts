import { GoogleGenAI } from "@google/genai";
import { AnalysisStats } from "../types";

export const generateChannelReport = async (
  stats: AnalysisStats,
  postSnippets: string[]
): Promise<string> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    return "Configuration Error: API_KEY is missing.";
  }

  const ai = new GoogleGenAI({ apiKey });

  // Filter out empty snippets and take a random sample if too many to avoid token limits
  const validSnippets = postSnippets.filter(s => s && s.trim().length > 0);
  const sampleSnippets = validSnippets.slice(0, 15); // Analyze last 15 posts text

  const prompt = `
    You are a social media analyst. Analyze the following Telegram channel performance.

    Channel: @${stats.channelName}
    Target Date: ${stats.targetDate}
    Time Window: ${stats.startTime} - ${stats.endTime}
    Total Posts Found in Window: ${stats.totalPosts}
    Total Views Accumulated: ${stats.totalViews}

    Here are snippets from some of the posts found in this timeframe:
    ${JSON.stringify(sampleSnippets)}

    Please provide a concise strategic report including:
    1. Engagement assessment (High/Low based on views vs post count).
    2. Content topic summary based on the snippets.
    3. Suggestion for future posting times or content strategy.
    
    Keep the tone professional and helpful.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    
    return response.text || "No insights generated.";
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    return `AI Analysis Failed: ${error.message}`;
  }
};