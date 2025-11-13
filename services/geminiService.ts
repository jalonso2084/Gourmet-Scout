import { GoogleGenAI } from "@google/genai";
import { Restaurant, Coordinates, GroundingChunk, UserProfile } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const parseJsonFromMarkdown = (markdown: string): any => {
  const jsonBlockRegex = /```json\s*([\s\S]*?)\s*```/;
  const match = markdown.match(jsonBlockRegex);
  if (match && match[1]) {
    try {
      return JSON.parse(match[1]);
    } catch (e) {
      console.error("Failed to parse JSON from markdown", e);
      throw new Error("The AI returned a response in an invalid format. Please try again.");
    }
  }
  
  // Fallback for cases where the AI might not use the markdown block
  try {
      return JSON.parse(markdown);
  } catch (e) {
      console.error("Failed to parse JSON directly", e);
  }

  throw new Error("Could not find a valid JSON block in the AI's response.");
};

export const findRestaurants = async (
  locationQuery: string,
  foodQuery: string,
  coordinates: Coordinates | null,
  profile: UserProfile
): Promise<{ restaurants: Restaurant[], sources: GroundingChunk[] }> => {
  
  let prompt = `Based on reviews and comments from Google Maps, find the 3 best restaurants near ${locationQuery} that match the description: "${foodQuery}".`;

  const hasPreferences = profile.cuisines || profile.dietaryNeeds || (profile.priceRange && profile.priceRange !== 'any');

  if (hasPreferences) {
    prompt += `\n\nPlease strongly consider the user's following preferences and prioritize restaurants that match them:`;
    if (profile.cuisines) {
        prompt += `\n- Preferred Cuisines: ${profile.cuisines}`;
    }
    if (profile.dietaryNeeds) {
        prompt += `\n- Dietary Needs: ${profile.dietaryNeeds}`;
    }
    if (profile.priceRange && profile.priceRange !== 'any') {
        prompt += `\n- Price Range: ${profile.priceRange}`;
    }
  }

  prompt += `\n\nFor each restaurant, provide its name, its rating out of 5 (e.g., 4.5), a short summary of why it's a great choice, and a one-sentence description of its ambiance.
  Return your response as a JSON object inside a markdown code block.
  The JSON object should be an array of objects, where each object has the keys "name", "rating", "summary", and "ambiance".
  Example:
  \`\`\`json
  [
    {
      "name": "The Golden Spoon",
      "rating": 4.8,
      "summary": "Famous for its authentic Italian pasta and highly-rated creamy carbonara. A local favorite for special occasions.",
      "ambiance": "A cozy and romantic setting with dim lighting and classic Italian decor."
    }
  ]
  \`\`\`
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{googleMaps: {}}],
        ...(coordinates && {
          toolConfig: {
            retrievalConfig: {
              latLng: {
                latitude: coordinates.latitude,
                longitude: coordinates.longitude
              }
            }
          }
        })
      },
    });

    const restaurants = parseJsonFromMarkdown(response.text) as Restaurant[];
    const sources = (response.candidates?.[0]?.groundingMetadata?.groundingChunks || []) as GroundingChunk[];

    return { restaurants, sources };
  } catch (error) {
    console.error("Error fetching from Gemini API:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to get recommendations: ${error.message}`);
    }
    throw new Error("An unknown error occurred while fetching recommendations.");
  }
};
