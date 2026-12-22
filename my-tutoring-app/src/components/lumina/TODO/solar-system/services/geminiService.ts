import { ai } from "../../../service/geminiClient";

export const getPlanetFact = async (planetName: string, gradeLevel: string = "3rd"): Promise<string> => {
  try {
    const prompt = `Tell me 2 amazing and fun facts about ${planetName} that a ${gradeLevel} grader would love to know. Keep it short (under 60 words). Format as a simple list.`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-flash-latest',
      contents: prompt,
    });

    return response.text || "Could not retrieve facts at this time.";
  } catch (error) {
    console.error("Error fetching planet fact:", error);
    return "Failed to load space facts. Try again later!";
  }
};

export const chatWithPlanet = async (planetName: string, userMessage: string): Promise<string> => {
  try {
        const response = await ai.models.generateContent({
            model: 'gemini-flash-latest',
            contents: `You are playing the role of the planet ${planetName} in a solar system explorer app for kids. Answer the following question from a student: "${userMessage}". Keep the answer friendly, educational, and relatively short (under 50 words).`,
        });
        return response.text || "I'm lost in space!";
    } catch (error) {
        console.error("Error chatting with planet:", error);
        return "Space interference! Try again.";
    }
}
