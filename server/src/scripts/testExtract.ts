import { extractVocabularyFromText } from '../controller/vocabularyController';
import type { Request, Response } from 'express';

async function run() {
  const text = process.argv.slice(2).join(' ') || 'Parents sat on benches, chatting and watching as kites danced in the gentle breeze.';

  // Mock req/res
  const req = {
    body: { text },
    user: { id: '000000000000000000000000', uid: 'mock-uid' }
  } as unknown as Request;

  const res = {
    status(code: number) { (this as any)._status = code; return this; },
    json(payload: any) { console.log(JSON.stringify(payload, null, 2)); return this; }
  } as unknown as Response;

  await extractVocabularyFromText(req, res);
}

run().catch((e) => { console.error(e); process.exit(1); });


