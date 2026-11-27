# Knowledge RAG Chatbot

A full-stack document Q&A chatbot using Retrieval-Augmented Generation (RAG).
Upload PDF, TXT, or Markdown files, then ask questions answered from retrieved
document passages with source citations.

## Stack
- React + Vite frontend
- Node.js + Express API
- OpenAI embeddings (`text-embedding-3-small`) and chat completions
- Persistent JSON vector store (cosine similarity)
- PDF/TXT/Markdown ingestion

## How RAG works
1. Extract text from an uploaded document.
2. Split it into overlapping chunks and retain filename/page metadata.
3. Create an embedding for every chunk.
4. Embed the user's question and retrieve the most similar chunks by cosine similarity.
5. Send only those retrieved passages to the language model.
6. Return an answer with source filenames and matching excerpts.

## Requirements
- Node.js 20+
- An OpenAI API key with API billing enabled

## Run locally (Windows PowerShell)
1. Extract this folder and open it in VS Code.
2. Open a terminal in the project root.
3. Install dependencies:
   ```powershell
   npm run install:all
   ```
4. Create `server/.env` by copying `server/.env.example`, then add your key:
   ```env
   OPENAI_API_KEY=your_key_here
   PORT=5000
   CLIENT_ORIGIN=http://localhost:5173
   DATA_DIR=./data
   CHAT_MODEL=gpt-4o-mini
   EMBEDDING_MODEL=text-embedding-3-small
   ```
5. Start both apps:
   ```powershell
   npm run dev
   ```
6. Open http://localhost:5173

Never commit `.env` or expose your API key in frontend code.

## Deploy
### Backend (Render)
- Push this repository to GitHub.
- Create a Render **Web Service** from the repository.
- Root Directory: `server`
- Build Command: `npm install`
- Start Command: `npm start`
- Add environment variables: `OPENAI_API_KEY`, `CLIENT_ORIGIN` (your deployed frontend URL),
  `CHAT_MODEL=gpt-4o-mini`, `EMBEDDING_MODEL=text-embedding-3-small`.
- Add a persistent disk mounted at `/opt/render/project/src/data`.
- Set `DATA_DIR=/opt/render/project/src/data`.
- Deploy and copy the backend URL.

### Frontend (Vercel)
- Import the same GitHub repository into Vercel.
- Root Directory: `client`
- Framework: Vite
- Add `VITE_API_URL=https://YOUR-BACKEND-URL`
- Deploy. Then update backend `CLIENT_ORIGIN` to the Vercel URL and redeploy backend.

Note: Render persistent disks may require a paid plan. Without a persistent disk, local document/vector data can be lost on redeploy or instance replacement.

## API
- `GET /api/health` - service status
- `GET /api/documents` - indexed documents
- `POST /api/documents` - upload one PDF/TXT/MD file (`multipart/form-data`, field `file`)
- `DELETE /api/documents/:id` - remove a document and its vectors
- `POST /api/chat` - `{ "question": "...", "history": [] }`

## Important
- This starter stores vectors as JSON on the backend disk. It is suitable for a personal/student project, not a high-volume multi-user production system.
- There is no authentication in this starter. Do not expose it publicly with sensitive documents until authentication and access controls are added.
- OpenAI API usage is billed separately from ChatGPT subscriptions.
