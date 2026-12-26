# WhatUSay

**Check a message before you send it, or see how a conversation really went.** Works in English and Arabic.

**Live app:** https://whatusay.vercel.app

![WhatUSay](docs/screenshot.png)

## What it does

**Check a message.** Paste a text or an email. You see how it will probably sound, what could go wrong, and a better version you can copy. Choose clearer, calmer, warmer, more formal or shorter.

**Review a chat.** Paste a conversation or record one. Each person gets their own result:

| Result | How it is found |
|---|---|
| Who talked most | Each person's share of the words, counted in code |
| Self-focus | "I, me, my" against "you, your" as a percentage, counted in code |
| Cut in | How often someone interrupted, estimated by the model |
| Next time | One practical tip for each person |
| The sentence that hurt most | A real quote, with a better way to say it |

**Made for real chats:**
- Reads plain `Name: text` lines and chats copied from WhatsApp, Telegram, Discord and Slack
- Works without names too: it guesses who said what, and you can correct it
- Handles formal writing, slang, Arabic dialects and Arabic in Latin letters ("7abibi")
- Records in English or Arabic, with a button to switch between two speakers
- Full right-to-left layout, light and dark themes, and phone, tablet and laptop sizes

## Run it

You need [Node.js 20.9 or newer](https://nodejs.org) and a [Groq API key](https://console.groq.com/keys).

```bash
git clone https://github.com/AbazarAdam/WhatUSay.git
cd WhatUSay
npm install
cp .env.example .env.local
npm run dev
```

Put your key in `.env.local`, then open http://localhost:3000. To deploy, add the same `GROQ_API_KEY` to your host's environment variables.

## How it works

```mermaid
graph LR
    A[Text or speech] --> B[Check the request]
    B --> C[Split by person and count in code]
    C --> D[Ask the model]
    D --> E[Check the reply]
    E --> F[Show the result]
```

Two rules shape the code:

1. **Count in code, judge with the model.** Language models are bad at counting, so every percentage comes from [`lib/`](lib).
2. **Never trust the reply.** A quote is shown only if someone really said it. If a rewrite loses or adds a number, date or link, the app points it out or rejects it.

| Folder | What is inside |
|---|---|
| `app/api` | Two small routes: `message` and `conversation` |
| `app/components` | The interface |
| `lib` | Reading chats, counting, prompts, reply checks and request checks |
| `tests` | Tests for all the logic in `lib` |

## Security

- **Prompt injection:** pasted text sits between tags with a random name for each request and is treated as untrusted. The model has no tools and no access to data, and its reply must match a strict schema. Replies with new links are rejected.
- **Cross-site scripting:** all output is escaped, and a strict content security policy allows only this app's own scripts.
- **Reliability:** if the main model is busy or its reply fails the checks, a second model answers.
- **Abuse:** requests from other websites are refused, input size is limited, and each visitor gets 15 checks a minute.
- **Secrets and logs:** the API key stays on the server. Logs contain status codes, never what people wrote.

The visitor limit is kept in memory for each server instance, so it slows abuse down but is not a full defence.

## Privacy

There is no database and nothing you write is saved by this app. The text is sent to Groq to be analysed, and recording uses your browser's speech service. Don't paste conversations you aren't allowed to share.

## Tests

```bash
npm test
```

They cover chat formats, counting in both languages, broken model replies, hostile input and request checks.

## Known limits

- Tone is a judgement, so results can be wrong, especially with sarcasm or inside jokes.
- Arabic often hides "I" and "you" inside other words, so self-focus is approximate in Arabic.
- Recording does not recognise voices. You switch the speaker yourself.
- In a chat without names, the model guesses who said what. You can correct the guess.
- On Groq's free plan the whole app shares a small daily number of checks.
- Only the first 3,000 characters of a message and 4,000 of a chat are checked.

## Built with

TypeScript, Next.js, React, Tailwind CSS, Radix UI and the Groq API

---

Built by [Abazar Adam](https://www.abazaradam.me)
