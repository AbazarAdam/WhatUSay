import { askModel } from '@/lib/ai';
import { readRequest } from '@/lib/guard';
import { toLang } from '@/lib/lang';
import { MESSAGE_LIMIT, messagePrompt, readMessageReply, toGoal } from '@/lib/message';

export async function POST(request: Request) {
  const checked = await readRequest(request);
  if ('refused' in checked) return checked.refused;

  const { body } = checked;
  const text = body.text.slice(0, MESSAGE_LIMIT);
  const prompt = messagePrompt(toGoal(body.goal), toLang(body.lang) ?? 'en');
  return askModel(prompt, text, (reply) => readMessageReply(reply, text));
}
