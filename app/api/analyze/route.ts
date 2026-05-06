import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';

// Initialize Groq client
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();

    if (!text || text.trim().length === 0) {
      return NextResponse.json({ error: 'No text provided' }, { status: 400 });
    }

    // Trim to avoid token limits (Llama 3 context ~8k, but keep safe for free tier)
    const trimmedText = text.slice(0, 4000);

    const prompt = `Analyze this conversation and return JSON only, no other text. Use this exact format:
{
  "interruptions": number (count of overlaps or interruptions like "Sorry to interrupt", "Let me stop you there"),
  "iYouRatio": number (ratio of "I" + "me" + "my" to "you" + "your" - higher means more self-focus),
  "sentimentSummary": string (one sentence summary of overall sentiment, e.g., "Mostly positive with slight tension"),
  "reframeSuggestion": string (one sentence suggesting a way to rephrase a key moment to improve communication)
}

Conversation:
"""${trimmedText}"""`;

    const completion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.1-8b-instant',
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) throw new Error('No response from Groq');

    const parsed = JSON.parse(content);
    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Detailed error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: `Analysis failed: ${errorMessage}` },
      { status: 500 }
    );
  }
}
