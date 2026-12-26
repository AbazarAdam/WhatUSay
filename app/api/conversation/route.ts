import { askModel } from '@/lib/ai';
import { CONVERSATION_LIMIT, conversationPrompt, measure, readConversationReply, toTranscript } from '@/lib/conversation';
import { readRequest } from '@/lib/guard';
import { toLang } from '@/lib/lang';

export async function POST(request: Request) {
  const checked = await readRequest(request);
  if ('refused' in checked) return checked.refused;

  const { body } = checked;
  const { turns, people } = measure(body.text.slice(0, CONVERSATION_LIMIT));
  const prompt = conversationPrompt(toLang(body.lang) ?? 'en');
  return askModel(prompt, toTranscript(turns, people), (reply) => readConversationReply(reply, turns, people));
}
