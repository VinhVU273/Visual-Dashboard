import { GoogleGenerativeAI } from '@google/generative-ai';

// Get API key from environment variable or user input
const getApiKey = (): string => {
  // Option 1: From environment variable
  const envKey = (import.meta as any).env?.VITE_GEMINI_API_KEY;
  if (envKey) return envKey;
  
  // Option 2: From localStorage (user can set it in settings)
  const storedKey = localStorage.getItem('gemini_api_key');
  if (storedKey) return storedKey;
  
  throw new Error('Gemini API key not found. Please set VITE_GEMINI_API_KEY or configure in settings.');
};

export interface VideoAnalysis {
  videoId: string;
  title: string;
  description: string;
  themes: string[];
  objects: string[];
  colors: string[];
  mood: string;
  sceneType: string;
}

export interface CommonThemes {
  commonThemes: string[];
  commonObjects: string[];
  commonColors: string[];
  commonMood: string;
  summary: string;
}

// Analyze a single video
export const analyzeVideo = async (
  videoId: string,
  title: string,
  frames: string[]
): Promise<VideoAnalysis> => {
  const apiKey = getApiKey();
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  // Convert frames to Gemini format
  const imageParts = frames.map(base64 => {
    const base64Data = base64.split(',')[1];
    return {
      inlineData: {
        data: base64Data,
        mimeType: 'image/jpeg',
      },
    };
  });

  const prompt = `Analyze these video frames from "${title}" and provide a detailed analysis in JSON format:
{
  "description": "Brief description of what's in the video",
  "themes": ["theme1", "theme2", ...],
  "objects": ["object1", "object2", ...],
  "colors": ["color1", "color2", ...],
  "mood": "mood description",
  "sceneType": "indoor/outdoor/studio/etc"
}

Be specific and detailed. Return ONLY valid JSON, no markdown formatting.`;

  try {
    console.log(`[GEMINI] Analyzing video: ${title} with ${imageParts.length} frames`);
    const result = await model.generateContent([prompt, ...imageParts]);
    const response = await result.response;
    const text = response.text();
    
    console.log(`[GEMINI] Raw response:`, text.substring(0, 200));
    
    // Parse JSON response (remove markdown code blocks if present)
    let jsonText = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    // Try to extract JSON if wrapped in other text
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonText = jsonMatch[0];
    }
    
    let analysis;
    try {
      analysis = JSON.parse(jsonText);
    } catch (parseError) {
      console.error('[GEMINI] JSON parse error:', parseError, 'Text:', jsonText);
      // Fallback: create a basic analysis from the text
      analysis = {
        description: text.substring(0, 200),
        themes: [],
        objects: [],
        colors: [],
        mood: 'unknown',
        sceneType: 'unknown',
      };
    }

    return {
      videoId,
      title,
      description: analysis.description || '',
      themes: Array.isArray(analysis.themes) ? analysis.themes : [],
      objects: Array.isArray(analysis.objects) ? analysis.objects : [],
      colors: Array.isArray(analysis.colors) ? analysis.colors : [],
      mood: analysis.mood || '',
      sceneType: analysis.sceneType || '',
    };
  } catch (error: any) {
    console.error('[GEMINI] Error analyzing video:', error);
    if (error?.message?.includes('API key')) {
      throw new Error('Invalid or missing Gemini API key. Please check your API key.');
    }
    throw new Error(`Gemini API error: ${error?.message || error}`);
  }
};

// Find common themes across multiple videos
export const findCommonThemes = async (
  analyses: VideoAnalysis[]
): Promise<CommonThemes> => {
  const apiKey = getApiKey();
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  const analysisSummary = analyses.map(a => ({
    title: a.title,
    themes: a.themes,
    objects: a.objects,
    colors: a.colors,
    mood: a.mood,
    sceneType: a.sceneType,
  }));

  const prompt = `Analyze these video analyses and find common themes, objects, colors, and mood across all videos. Return JSON format:
{
  "commonThemes": ["theme1", "theme2", ...],
  "commonObjects": ["object1", "object2", ...],
  "commonColors": ["color1", "color2", ...],
  "commonMood": "overall mood description",
  "summary": "Brief summary of what these videos have in common"
}

Video analyses:
${JSON.stringify(analysisSummary, null, 2)}

Return ONLY valid JSON, no markdown formatting.`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    const jsonText = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const commonThemes = JSON.parse(jsonText);

    return {
      commonThemes: commonThemes.commonThemes || [],
      commonObjects: commonThemes.commonObjects || [],
      commonColors: commonThemes.commonColors || [],
      commonMood: commonThemes.commonMood || '',
      summary: commonThemes.summary || '',
    };
  } catch (error) {
    console.error('Error finding common themes:', error);
    throw error;
  }
};

