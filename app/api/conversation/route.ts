import { askModel } from '@/lib/ai';
import {
  CONVERSATION_LIMIT,
  conversationPrompt,
  conversationSchema,
  readChat,
  readConversationReply,
  toTranscript,
} from '@/lib/conversation';
import { readRequest } from '@/lib/guard';
import { toLang } from '@/lib/lang';

export async function POST(request: Request) {
  const checked = await readRequest(request);
  if ('refused' in checked) return checked.refused;

  const { body } = checked;
  const lang = toLang(body.lang) ?? 'en';
  const chat = readChat(body.text.slice(0, CONVERSATION_LIMIT));
  return askModel({
    prompt: conversationPrompt(lang, chat),
    text: toTranscript(chat),
    schema: conversationSchema(chat),
    read: (reply) => readConversationReply(reply, chat, lang),
  });
}
