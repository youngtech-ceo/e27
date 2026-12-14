import type { IncomingMessage, ServerResponse } from 'node:http';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { runAskFallback, type ConversationTurn, type FirebaseContextItem } from './api/_askEngine';
import { runNeuralTts } from './api/_ttsEngine';

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(raw || '{}') as Record<string, unknown>);
      } catch (err) {
        reject(err);
      }
    });
  });
}

function localApiPlugin(): Plugin {
  return {
    name: 'local-api-plugin',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      const mergedEnv = {
        GEMINI_API_KEY: env.GEMINI_API_KEY || process.env.GEMINI_API_KEY,
        GEMINI_MODEL: env.GEMINI_MODEL || process.env.GEMINI_MODEL,
        OPENAI_API_KEY: env.OPENAI_API_KEY || process.env.OPENAI_API_KEY,
        GROQ_API_KEY: env.GROQ_API_KEY || process.env.GROQ_API_KEY,
        OPENROUTER_API_KEY: env.OPENROUTER_API_KEY || process.env.OPENROUTER_API_KEY,
        ELEVENLABS_API_KEY: env.ELEVENLABS_API_KEY || process.env.ELEVENLABS_API_KEY,
        ELEVENLABS_VOICE_ID: env.ELEVENLABS_VOICE_ID || process.env.ELEVENLABS_VOICE_ID,
        WEB_SEARCH_PROVIDER: env.WEB_SEARCH_PROVIDER || process.env.WEB_SEARCH_PROVIDER,
        WEB_SEARCH_API_KEY: env.WEB_SEARCH_API_KEY || process.env.WEB_SEARCH_API_KEY,
        SERPER_API_KEY: env.SERPER_API_KEY || process.env.SERPER_API_KEY,
        TAVILY_API_KEY: env.TAVILY_API_KEY || process.env.TAVILY_API_KEY,
        GOOGLE_CSE_ID: env.GOOGLE_CSE_ID || process.env.GOOGLE_CSE_ID,
      };

      server.middlewares.use('/api/ask', (req: IncomingMessage, res: ServerResponse) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
          return;
        }
        void (async () => {
          try {
            const parsed = await readJsonBody(req);
            const result = await runAskFallback(
              String(parsed.question ?? ''),
              parsed.language ? String(parsed.language) : undefined,
              mergedEnv,
              Array.isArray(parsed.history) ? (parsed.history as ConversationTurn[]) : [],
              Array.isArray(parsed.firebaseContext)
                ? (parsed.firebaseContext as FirebaseContextItem[])
                : []
            );
            res.statusCode = result.statusCode;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(result.payload));
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                ok: false,
                error: err instanceof Error ? err.message : 'Invalid request',
              })
            );
          }
        })();
      });

      server.middlewares.use('/api/tts', (req: IncomingMessage, res: ServerResponse) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }
        void (async () => {
          try {
            const parsed = await readJsonBody(req);
            const result = await runNeuralTts(
              String(parsed.text ?? ''),
              parsed.language ? String(parsed.language) : undefined,
              mergedEnv
            );
            res.statusCode = result.statusCode;
            res.setHeader('Content-Type', result.contentType);
            if (result.audioBuffer) {
              res.end(result.audioBuffer);
            } else {
              res.end(JSON.stringify({ error: result.error ?? 'TTS unavailable' }));
            }
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                error: err instanceof Error ? err.message : 'TTS error',
              })
            );
          }
        })();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localApiPlugin()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/testSetup.ts'],
  },
});
