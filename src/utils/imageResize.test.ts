import assert from 'node:assert/strict';
import test from 'node:test';
import {
  downscaleImageFilesSequential,
  processFilesSequentially,
} from './imageResize.ts';

test('processFilesSequentially strictly enforces concurrency = 1 and ordered progress', async () => {
  let activeCount = 0;
  let maxConcurrent = 0;
  const progressCalls: Array<[number, number]> = [];
  const executionOrder: string[] = [];

  const inputs = ['foto-1.jpg', 'foto-2.jpg', 'foto-3.jpg'];
  const { results, errors } = await processFilesSequentially(
    inputs,
    async (name) => {
      activeCount += 1;
      maxConcurrent = Math.max(maxConcurrent, activeCount);
      executionOrder.push(`start:${name}`);
      await new Promise((resolve) => setTimeout(resolve, 15));
      executionOrder.push(`end:${name}`);
      activeCount -= 1;
      return `compressed:${name}`;
    },
    (current, total) => {
      progressCalls.push([current, total]);
    }
  );

  assert.equal(maxConcurrent, 1);
  assert.deepEqual(progressCalls, [
    [1, 3],
    [2, 3],
    [3, 3],
  ]);
  assert.deepEqual(executionOrder, [
    'start:foto-1.jpg',
    'end:foto-1.jpg',
    'start:foto-2.jpg',
    'end:foto-2.jpg',
    'start:foto-3.jpg',
    'end:foto-3.jpg',
  ]);
  assert.deepEqual(results, [
    'compressed:foto-1.jpg',
    'compressed:foto-2.jpg',
    'compressed:foto-3.jpg',
  ]);
  assert.deepEqual(errors, []);
});

test('processFilesSequentially records individual failures and continues remaining files', async () => {
  const { results, errors } = await processFilesSequentially(
    ['ok-1', 'broken-2', 'ok-3'],
    async (item) => {
      if (item === 'broken-2') {
        throw new Error('Berkas gambar rusak.');
      }
      return `data:image/jpeg;base64,${item}`;
    }
  );

  assert.deepEqual(results, [
    'data:image/jpeg;base64,ok-1',
    'data:image/jpeg;base64,ok-3',
  ]);
  assert.deepEqual(errors, ['Berkas gambar rusak.']);
});

test('downscaleImageFilesSequential rejects non-image files cleanly without throwing', async () => {
  const progress: Array<[number, number]> = [];
  const fakePdf = new File(['%PDF-1.4'], 'doc.pdf', { type: 'application/pdf' });
  const fakeTxt = new File(['hello'], 'notes.txt', { type: 'text/plain' });

  const { results, errors } = await downscaleImageFilesSequential([fakePdf, fakeTxt], {
    onProgress: (current, total) => progress.push([current, total]),
  });

  assert.deepEqual(progress, [
    [1, 2],
    [2, 2],
  ]);
  assert.deepEqual(results, []);
  assert.equal(errors.length, 2);
  assert.match(errors[0], /Berkas harus berupa gambar/);
});
