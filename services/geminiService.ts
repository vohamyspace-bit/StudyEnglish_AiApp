import { GoogleGenAI, Modality, Type } from "@google/genai";
import { Level, AnalysisResult, Duration, Lesson, HistoryEntry } from '../types';
import { GOOGLE_SHEET_ID } from '../config';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

// --- Gemini API Functions ---

export async function generateScript(level: Level, type: string, topic: string, duration: Duration): Promise<string[]> {
    let sentenceCountInstruction = '';
    switch (duration) {
        case Duration.SHORT:
            sentenceCountInstruction = 'create a short script of 2-3 simple sentences.';
            break;
        case Duration.LONG:
            sentenceCountInstruction = 'create a long and more complex script of 6-8 sentences.';
            break;
        case Duration.MEDIUM:
        default:
            sentenceCountInstruction = 'create a medium-length script of 4-5 sentences.';
            break;
    }

    const prompt = `
        Please generate an English audio script for a dictation exercise based on the following criteria:
        - Proficiency Level: ${level}
        - Content Type: ${type}
        - Topic: ${topic}
        - Length: ${duration}

        Guidelines:
        - Based on the Length setting, ${sentenceCountInstruction}
        - The complexity of vocabulary and grammar should match the Proficiency Level.
        
        IMPORTANT: Each sentence must be on a new line. Do not number the sentences or add any other formatting.
        For example:
        The first sentence is here.
        The second sentence follows.
        And another one.
        
        Only output the raw script content.
    `;
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        const script = response.text.trim();
        if (script) {
            // Split by newline and filter out any empty lines
            return script.split('\n').filter(sentence => sentence.trim().length > 0);
        }
        throw new Error('Received an empty script from the API.');
    } catch (error) {
        console.error("Error generating script:", error);
        throw new Error("Could not generate a new script.");
    }
}


export async function generateSpeech(text: string, voiceName: string): Promise<string> {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: text }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: voiceName },
                    },
                },
            },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

        if (!base64Audio) {
            throw new Error("No audio data received from API.");
        }
        return base64Audio;
    } catch (error) {
        console.error("Error generating speech:", error);
        throw new Error("Could not generate audio for the sentence.");
    }
}

export async function analyzeSentence(sentence: string): Promise<AnalysisResult> {
    const prompt = `
        Analyze the following English sentence for a Vietnamese learner. Provide:
        1.  A brief grammatical analysis (e.g., subject, verb, object, clauses).
        2.  The full IPA phonetic transcription.
        3.  A clear Vietnamese translation.
        
        Sentence: "${sentence}"
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        analysis: { type: Type.STRING, description: 'Grammatical analysis of the sentence.' },
                        ipa: { type: Type.STRING, description: 'IPA phonetic transcription.' },
                        translation: { type: Type.STRING, description: 'Vietnamese translation.' },
                    },
                    required: ["analysis", "ipa", "translation"],
                },
            },
        });

        const jsonText = response.text.trim();
        return JSON.parse(jsonText) as AnalysisResult;
    } catch (error) {
        console.error("Error analyzing sentence:", error);
        throw new Error("Could not analyze the sentence.");
    }
}


export async function analyzePronunciation(sentence: string, userAudioBase64: string): Promise<string> {
    const audioPart = {
        inlineData: {
            mimeType: 'audio/webm',
            data: userAudioBase64,
        },
    };

    const textPart = {
        text: `
            You are an expert English pronunciation coach for Vietnamese learners.
            A student has recorded themselves saying an English sentence.
            The original sentence is: "${sentence}"
            
            Please analyze their pronunciation based on the provided audio. 
            Provide feedback in Vietnamese, formatted in Markdown, covering the following points:
            
            1.  **Điểm Tốt (Positive Points):** Compliment them on specific words or sounds they pronounced well.
            2.  **Cần Cải Thiện (Areas for Improvement):** Identify specific words or sounds that were mispronounced. Clearly explain the mistake and provide a simple guide on how to correct it (e.g., "Âm /s/ ở cuối từ 'words' chưa rõ, bạn hãy đặt lưỡi gần răng cửa và thổi hơi ra nhẹ nhàng").
            3.  **Lưu Loát & Ngữ Điệu (Fluency & Intonation):** Comment on their overall rhythm, pacing, and intonation compared to a native speaker.
            4.  **Tổng Quan (Overall):** Give a summary and an encouraging closing remark.
            
            Be encouraging, clear, and concise.
        `,
    };

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro', 
            contents: { parts: [textPart, audioPart] },
        });

        return response.text;
    } catch (error) {
        console.error("Error analyzing pronunciation:", error);
        throw new Error("Không thể phân tích phát âm. Vui lòng thử lại.");
    }
}

export async function assessUserLevel(history: HistoryEntry[]): Promise<string> {
    // Sanitize history to send only relevant data
    const historySummary = history.map(h => ({
        level: h.level,
        score: `${h.correct}/${h.total}`
    }));

    const prompt = `
        As an expert English learning coach for Vietnamese students, analyze the following learning history which shows a user's performance on dictation exercises at different levels.

        Learning History (last 50 entries):
        ${JSON.stringify(historySummary.slice(-50), null, 2)}

        Based on this data, please provide an assessment in Vietnamese, formatted in Markdown. Your analysis should include:

        1.  **Đánh giá Trình độ Hiện tại (Current Level Assessment):** Based on their accuracy at 'Sơ cấp', 'Trung cấp', and 'Nâng cao' levels, what is their most likely current listening proficiency? (e.g., "Vững Sơ cấp, đang chinh phục Trung cấp").
        2.  **Điểm Mạnh (Strengths):** Mention the levels where they are performing well.
        3.  **Điểm Cần Cải Thiện (Areas for Improvement):** Point out levels where they struggle more.
        4.  **Lời Khuyên (Recommendation):** Suggest what level they should focus on practicing next.

        Keep the tone encouraging, positive, and helpful. Output only the analysis in Vietnamese.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Error assessing user level:", error);
        throw new Error("Không thể tạo đánh giá. Vui lòng thử lại.");
    }
}


export async function fetchLessonsFromSheet(): Promise<Lesson[]> {
    if (!GOOGLE_SHEET_ID) {
        console.warn("GOOGLE_SHEET_ID is not set in config.ts. Skipping lesson fetch.");
        return [];
    }

    const sheetName = 'Lessons';
    const url = `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${sheetName}`;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Failed to fetch sheet: ${response.statusText}`);
        }
        const csvText = await response.text();
        
        const rows = csvText.trim().split('\n').slice(1);
        const lessons: Lesson[] = rows.map(row => {
            const columns = row.match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g) || [];
            const cleanedColumns = columns.map(col => col.trim().replace(/^"|"$/g, ''));
            
            const [title, level, type, topic, scriptRaw] = cleanedColumns;
            
            if (!title || !level || !type || !topic || !scriptRaw) {
                return null;
            }

            const script = scriptRaw.split('||').map(s => s.trim()).filter(s => s.length > 0);
            
            return { title, level, type, topic, script };
        }).filter((lesson): lesson is Lesson => lesson !== null);

        return lessons;

    } catch (error) {
        console.error("Error fetching lessons from Google Sheet:", error);
        throw new Error("Không thể tải danh sách bài học. Vui lòng kiểm tra lại GOOGLE_SHEET_ID và đảm bảo sheet được chia sẻ công khai.");
    }
}

export async function fetchOptionsFromSheet(): Promise<{ levels: string[]; types: string[]; topics: string[]; }> {
    if (!GOOGLE_SHEET_ID) {
        console.warn("GOOGLE_SHEET_ID is not set in config.ts. Skipping options fetch.");
        return { levels: [], types: [], topics: [] };
    }

    const sheetName = 'options';
    const url = `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${sheetName}`;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Lỗi khi tải sheet 'options': ${response.statusText}. Hãy chắc chắn rằng sheet tồn tại và được chia sẻ công khai.`);
        }
        const csvText = await response.text();
        
        const rows = csvText.trim().split('\n');
        if (rows.length < 2) {
             throw new Error("Sheet 'options' trống hoặc chỉ có dòng tiêu đề.");
        }
        
        const headersRaw = rows[0].match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g) || [];
        const headers = headersRaw.map(h => h.trim().replace(/^"|"$/g, ''));
        
        const dataRows = rows.slice(1);

        const levelIndex = headers.indexOf('Level');
        const typeIndex = headers.indexOf('Type');
        const topicIndex = headers.indexOf('Topic');

        if (levelIndex === -1 || typeIndex === -1 || topicIndex === -1) {
            throw new Error("Sheet 'options' phải có các cột tiêu đề: 'Level', 'Type', và 'Topic'.");
        }
        
        const levels = new Set<string>();
        const types = new Set<string>();
        const topics = new Set<string>();
        
        dataRows.forEach(row => {
            const columns = row.match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g) || [];
            const cleanedColumns = columns.map(col => col.trim().replace(/^"|"$/g, ''));
            
            if (cleanedColumns[levelIndex]) levels.add(cleanedColumns[levelIndex]);
            if (cleanedColumns[typeIndex]) types.add(cleanedColumns[typeIndex]);
            if (cleanedColumns[topicIndex]) topics.add(cleanedColumns[topicIndex]);
        });
        
        return {
            levels: Array.from(levels),
            types: Array.from(types),
            topics: Array.from(topics),
        };

    } catch (error) {
        console.error("Error fetching options from Google Sheet:", error);
        if (error instanceof Error) {
            throw new Error(`Không thể tải các tùy chọn. ${error.message}`);
        }
        throw new Error("Không thể tải các tùy chọn do lỗi không xác định.");
    }
}
