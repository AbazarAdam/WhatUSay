# WhatUSay

**Paste or record a conversation and get quick feedback on how it went.**

WhatUSay is a small web app that sends a conversation to a large language model and shows four things: how often people interrupted, how self-focused the talk was, the overall mood, and one better way to phrase a key moment.

**Live app:** https://whatusay.vercel.app

![WhatUSay start screen](docs/screenshot.png)

## What you get

| Result | Meaning |
|---|---|
| **Interruptions** | How many times someone cut in |
| **I / You ratio** | "I, me, my" compared with "you, your". Higher means more self-focused. Counted in code, not by the model |
| **Overall mood** | How the conversation felt, in one sentence |
| **A better way to say it** | A kinder or clearer version of one key moment |

Each result has an info icon that explains it: hover with a mouse or tap on a phone. New here? Press **Try an example**.

You can also record with your microphone in browsers that support speech recognition, and switch between light and dark themes. The layout adapts to phones, tablets and laptops.

## Run it

You need [Node.js 20.9 or newer](https://nodejs.org) and a [Groq API key](https://console.groq.com/keys).

```bash
git clone https://github.com/AbazarAdam/WhatUSay.git
cd WhatUSay
npm install
```

Copy `.env.example` to a new file named `.env.local`, then add your key:

```bash
GROQ_API_KEY=your_key_here
```

`.env.local` is ignored by Git, so your key stays off GitHub.

Start the app and open http://localhost:3000:

```bash
npm run dev
```

To use a different Groq model, add `GROQ_MODEL=model_name` to the same file. The default is `openai/gpt-oss-20b`.

## Deploy to Vercel

1. Import the repository in Vercel.
2. In the project's environment variables, add `GROQ_API_KEY` for Production and Preview.
3. Deploy. If you change the key later, redeploy so the app picks it up.

## How it works

```mermaid
graph LR
    A[Paste or record] --> B[Next.js page]
    B -->|POST /api/analyze| C[API route]
    C -->|Prompt, JSON mode| D[Groq LLM]
    D --> E[Check the reply]
    C --> F[Count I / You words]
    E --> B
    F --> B
```

- **The API key stays on the server.** The browser only talks to the app's own API route.
- **The model's reply is checked before it is shown.** If a number or sentence is missing or invalid, the API returns a clear error and the page keeps working.
- **The I / You ratio is counted in code.** In testing, the model got the count wrong, so [`lib/pronouns.ts`](lib/pronouns.ts) does it instead.
- **Recording uses the browser's Web Speech API**, so there is no audio upload code in this app.

### API

`POST /api/analyze` with `{ "text": "..." }` returns:

```json
{
  "interruptions": 2,
  "iCount": 6,
  "youCount": 4,
  "iYouRatio": 1.5,
  "sentimentSummary": "Tense but polite",
  "reframeSuggestion": "Ask what they need before offering a solution."
}
```

`iYouRatio` is `null` when nobody says "you".

| Status | When |
|---|---|
| `400` | The text is empty |
| `429` | Groq's rate limit was reached |
| `500` | The API key is missing or rejected, or the request to Groq failed |
| `502` | The model's reply was not usable |

## Tests

```bash
npm test
```

The tests cover the I / You count, including contractions, speaker names and conversations without "you".

## Privacy

This app has no database and does not save conversations. The text you analyse **is sent to Groq**, and some browsers send recorded audio to their own speech service. Don't use it for conversations you aren't allowed to share.

## Known limits

- Only the first 4,000 characters are analysed.
- The API route has no rate limit of its own, only Groq's.
- Recording is set to English and doesn't identify who is speaking.
- Interruptions, the mood and the suggestion come from the model, so treat them as feedback, not exact measurements.
- The I / You count only knows English words.

## Next steps

- Build a small set of labelled conversations to measure how accurate the results are
- Add automated tests for the API route
- Support Arabic

## Built with

TypeScript, Next.js 16, React 19, Tailwind CSS, shadcn/ui, Groq API

---

Built by [Abazar Adam](https://www.abazaradam.me)
