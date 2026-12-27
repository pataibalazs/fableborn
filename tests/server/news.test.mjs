// The page that says what is new: it can be reached, its pictures are there, and it has no code of its own.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const ROOT = new URL('../../', import.meta.url);
const readOwn = (path) => readFile(new URL(path, ROOT));
const textOf = async (path) => String(await readOwn(path));

test('the address leads to the page, and the front page leads to the address', async () => {
  const { rewrites } = JSON.parse(await textOf('vercel.json'));
  const rule = rewrites.find(({ source }) => source === '/news');
  const page = await textOf(rule.destination.slice(1));
  assert.match(page, /<h1>What's new<\/h1>/);
  assert.match(await textOf('front.html'), /href="\/news"/);
});

test('it has only the scripts of the languages, and every picture is there and has words for readers', async () => {
  const page = await textOf('news.html');
  const scripts = [...page.matchAll(/<script[^>]*>/g)].map(([tag]) => tag);
  assert.deepEqual(scripts, ['<script src="src/languages/language.js">', '<script src="src/languages/page.js">']);
  const pictures = [...page.matchAll(/<img [^>]*src="([^"]+)" width="96" height="52" alt="[^"]{20,}"/g)].map(([, path]) => path);
  const all = page.match(/<img /g);
  assert.equal(pictures.length, all.length);
  for (const path of pictures) {
    const picture = await readOwn(path);
    assert.deepEqual([picture.readUInt32BE(16), picture.readUInt32BE(20)], [96, 52], path); // the size in a PNG
  }
});
