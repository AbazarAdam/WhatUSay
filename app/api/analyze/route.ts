import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';
import { MAX_CHARS } from '@/lib/limits';

const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';

interface Analysis {
  interruptions: number;
  iYouRatio: number;
  sentimentSummary: string;
  reframeSuggestion: string;
}

// The model's reply is untrusted input: check it before the UI uses it.
function parseAnalysis(content: string): Analysis | null {
  let data: Record<string, unknown> | null;
  try {
    data = JSON.parse(content);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object') return null;

  const interruptions = parseFloat(String(data.interruptions));
  const iYouRatio = parseFloat(String(data.iYouRatio));
  const { sentimentSummary, reframeSuggestion } = data;

  if (!Number.isFinite(interruptions) || !Number.isFinite(iYouRatio)) return null;
  if (typeof sentimentSummary !== 'string' || typeof reframeSuggestion !== 'string') return null;

  return { interruptions, iYouRatio, sentimentSummary, reframeSuggestion };
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    console.error('GROQ_API_KEY is not set');
    return NextResponse.json(
      { error: 'The AI service is not set up yet. Please try again later.' },
      { status: 500 }
    );
  }

  try {
    const { text } = await request.json();

    if (typeof text !== 'string' || text.trim().length === 0) {
      return NextResponse.json({ error: 'No text provided' }, { status: 400 });
    }

    // Keep requests small enough for the free tier
    const trimmedText = text.slice(0, MAX_CHARS);

    const prompt = `Analyze this conversation and return JSON only, no other text. Use this exact format:
{
  "interruptions": number (count of overlaps or interruptions like "Sorry to interrupt", "Let me stop you there"),
  "iYouRatio": number (ratio of "I" + "me" + "my" to "you" + "your" - higher means more self-focus),
  "sentimentSummary": string (one sentence summary of overall sentiment, e.g., "Mostly positive with slight tension"),
  "reframeSuggestion": string (one sentence suggesting a way to rephrase a key moment to improve communication)
}

Conversation:
"""${trimmedText}"""`;

    const groq = new Groq({ apiKey });
    const completion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: MODEL,
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });

    const analysis = parseAnalysis(completion.choices[0]?.message?.content ?? '');
    if (!analysis) {
      return NextResponse.json(
        { error: 'The model returned an unexpected answer. Please try again.' },
        { status: 502 }
      );
    }

    return NextResponse.json(analysis);
  } catch (error) {
    console.error('Detailed error:', error);
    // Keep provider details in the server log, not in the visitor's browser
    const status = error instanceof Groq.APIError ? error.status : undefined;
    const message =
      status === 401
        ? 'The AI service is not available right now. Please try again later.'
        : status === 429
          ? 'Too many requests right now. Please wait a moment and try again.'
          : 'Analysis failed. Please try again.';
    return NextResponse.json({ error: message }, { status: status === 429 ? 429 : 500 });
  }
}
