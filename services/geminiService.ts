import { GoogleGenAI } from "@google/genai";
import { GameState } from '../types';

const getGeminiClient = () => {
    const apiKey = process.env.API_KEY || '';
    if (!apiKey) {
        console.warn("API Key not found in process.env");
        return null;
    }
    return new GoogleGenAI({ apiKey });
};

export const analyzeSpot = async (gameState: GameState, hand?: string) => {
    const ai = getGeminiClient();
    if (!ai) return "Please configure your API Key to use the AI Coach.";

    const boardStr = gameState.board.map(c => c.rank + c.suit).join(' ');
    
    const prompt = `
    You are a world-class Poker GTO (Game Theory Optimal) Coach.
    Analyze the following Texas Hold'em spot briefly.
    
    Situation: ${gameState.heroPos} vs ${gameState.villainPos}.
    Street: ${gameState.street}
    Board: ${boardStr}
    Pot: ${gameState.pot} BB
    
    ${hand ? `Focus specifically on the hand: ${hand}.` : 'Give a general strategy overview for the Hero regarding range morphology and frequencies.'}
    
    Keep the answer concise, strategic, and professional. Use poker terminology (equity, polarization, range advantage).
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: prompt,
            config: {
                thinkingConfig: { thinkingBudget: 0 } // Fast response for UI
            }
        });
        return response.text;
    } catch (error) {
        console.error("Gemini API Error:", error);
        return "Unable to analyze spot at this time. Please check your connection or API limit.";
    }
};
