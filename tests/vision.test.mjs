import test from 'node:test';
import assert from 'node:assert/strict';
import { recognizeImageWithModel } from '../server/vision.js';

const DATA_URL = 'data:image/png;base64,iVBORw0KGgo=';

function fakeCtx(outputs, options = {}) {
  const modalities = options.modalities || ['text', 'image'];
  const calls = [];
  const saved = [];
  const llm = {
    async *stream(request) {
      calls.push(request);
      const output = outputs.shift();
      if (output === undefined) throw new Error('unexpected extra model call');
      yield { type: 'text-delta', text: output };
      yield { type: 'finish', reason: { kind: 'stop' }, requestId: 'req-1' };
    },
    async resolveModelInfo() {
      return {
        provider: 'fake', model: 'vision-model', inputModalities: modalities,
        reasoning: { efforts: [{ id: 'off', name: 'Off' }, { id: 'low', name: 'Low' }, { id: 'high', name: 'High' }], defaultEffort: 'high' },
      };
    },
  };
  const ctx = {
    get(name) {
      if (name === 'llm') return llm;
      if (name === 'attachments') {
        return {
          async saveImage(input) {
            saved.push(input);
            return { attachmentId: 'sha256:abc', mediaType: input.mediaType, bytes: input.data.length, width: 10, height: 10 };
          },
        };
      }
      if (name === 'agentDefaultModel') return { currentSelection: () => ({ provider: 'fake', model: 'vision-model' }) };
      return undefined;
    },
  };
  return { ctx, calls, saved };
}

test('photo recognition sends the image as a model image block', async () => {
  const fake = fakeCtx(['  3. 解 方 程 2x + 5 = 17  ']);
  const result = await recognizeImageWithModel(fake.ctx, { name: 'photo.png', dataUrl: DATA_URL, provider: 'fake', model: 'vision-model' }, 'question');
  assert.equal(result.ok, true);
  assert.equal(result.engine, 'model-vision');
  assert.equal(result.text, '3. 解方程 2x + 5 = 17');
  assert.equal(fake.saved.length, 1);
  assert.equal(fake.saved[0].mediaType, 'image/png');
  assert.equal(fake.calls.length, 1);
  const content = fake.calls[0].messages[0].content;
  assert.equal(content[0].type, 'text');
  assert.equal(content[1].type, 'image');
  assert.equal(content[1].attachment.attachmentId, 'sha256:abc');
  assert.ok(fake.calls[0].system.includes('不解答题目'));
  assert.ok(fake.calls[0].system.includes('只输出识别到的文字'));
  assert.equal(fake.calls[0].reasoningEffort, 'low', 'photo transcription uses low reasoning for accuracy');
  assert.equal(fake.calls[0].maxTokens, undefined, 'photo recognition leaves the output cap to the model default');
});

test('classroom material photos use notes wording and the same model path', async () => {
  const fake = fakeCtx(['牛顿第一定律：一切物体在没有受到力的作用时，总保持静止状态或匀速直线运动状态。']);
  const result = await recognizeImageWithModel(fake.ctx, { name: 'board.png', dataUrl: DATA_URL }, 'notes');
  assert.equal(result.engine, 'model-vision');
  assert.ok(result.text.includes('牛顿第一定律'));
  const userText = fake.calls[0].messages[0].content[0].text;
  assert.ok(userText.includes('课堂材料图片'));
  assert.equal(fake.calls[0].messages[0].content[1].type, 'image');
});

test('a text-only model is rejected before any model call or image storage', async () => {
  const fake = fakeCtx([], { modalities: ['text'] });
  await assert.rejects(
    () => recognizeImageWithModel(fake.ctx, { dataUrl: DATA_URL }),
    (error) => error.code === 'MODEL_NO_VISION' && error.message.includes('DeepSeek-V4.1-Flash'),
  );
  assert.equal(fake.calls.length, 0);
  assert.equal(fake.saved.length, 0);
});

test('an empty model answer is reported as a clear empty-result warning', async () => {
  const fake = fakeCtx(['```\n```']);
  const result = await recognizeImageWithModel(fake.ctx, { dataUrl: DATA_URL });
  assert.equal(result.text, '');
  assert.ok(result.warnings.some((item) => item.includes('没有识别到文字')));
  assert.equal(result.requiresConfirmation, true);
});
