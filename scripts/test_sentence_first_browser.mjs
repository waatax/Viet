import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { preview } from 'vite';

const browser = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
].find(path => path && existsSync(path));
assert(browser, 'Set CHROME_PATH to a Chromium browser executable.');
assert(existsSync('dist/index.html'), 'Run npm run build to produce the site first.');
const temporaryRoot = resolve(tmpdir());
const profile = mkdtempSync(join(temporaryRoot, 'viet-sentence-browser-'));
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = 'http://127.0.0.1:' + server.httpServer.address().port + '/Viet/';
const audioManifest = JSON.parse(readFileSync('src/data/sentenceFirstAudio.json', 'utf8'));
const chrome = spawn(browser, [
  '--headless=new', '--remote-debugging-pipe', '--no-first-run', '--disable-default-apps',
  '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--no-proxy-server',
  '--user-data-dir=' + profile, 'about:blank',
], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
let browserLog = '';
chrome.stderr.setEncoding('utf8').on('data', message => { browserLog += message; });

async function until(task, description, timeout = 12000) {
  const start = Date.now();
  let last;
  while (Date.now() - start < timeout) {
    try {
      if (await task()) return;
    } catch (error) { last = error; }
    await sleep(75);
  }
  throw new Error('Timed out: ' + description, { cause: last });
}

try {
  let sequence = 0;
  let sessionId;
  const pending = new Map();
  const pageErrors = [];
  const responseUrls = [];
  const onMessage = payload => {
    if (payload.method === 'Runtime.exceptionThrown') pageErrors.push(payload.params.exceptionDetails);
    if (payload.method === 'Network.responseReceived' && payload.params.response.status < 400) {
      responseUrls.push(payload.params.response.url);
    }
    if (!pending.has(payload.id)) return;
    const [resolveCall, reject, timer] = pending.get(payload.id);
    clearTimeout(timer);
    pending.delete(payload.id);
    if (payload.error) reject(new Error(JSON.stringify(payload.error)));
    else resolveCall(payload.result);
  };
  let buffer = '';
  chrome.stdio[4].setEncoding('utf8').on('data', data => {
    buffer += data;
    let end;
    while ((end = buffer.indexOf('\0')) !== -1) {
      onMessage(JSON.parse(buffer.slice(0, end)));
      buffer = buffer.slice(end + 1);
    }
  });
  chrome.stdio[3].on('error', () => { /* Command timeouts report the browser log. */ });
  const send = (method, params = {}) => new Promise((resolveCall, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('Browser command timed out: ' + method + '\n' + browserLog));
    }, 25000);
    pending.set(id, [resolveCall, reject, timer]);
    chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
  });
  const evaluate = async expression => {
    const reply = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (reply.exceptionDetails) throw Error(reply.exceptionDetails.exception?.description || expression);
    return reply.result.value;
  };
  const button = text => `[...document.querySelectorAll(document.querySelector('.sentence-first') ? '.sentence-first button' : 'button')]
    .find(el => el.offsetWidth && el.textContent.trim() === ${JSON.stringify(text)})`;
  const input = label => `[...document.querySelectorAll('label')].find(el => el.offsetWidth && el.textContent.trim().startsWith(${JSON.stringify(label)}))?.querySelector('input, select')`;
  const visibleText = async text => {
    try {
      await until(() => evaluate(`document.body.innerText.includes(${JSON.stringify(text)})`), text);
    } catch (error) {
      const details = await evaluate(`location.hash + '\\n' + (document.querySelector('.sf-content') ?? document.querySelector('main'))?.innerText.slice(0, 900)`);
      throw new Error(error.message + '\n' + details, { cause: error });
    }
  };
  const click = async text => {
    const node = button(text);
    await until(() => evaluate(`Boolean(${node})`), text);
    await evaluate(`(${node}).scrollIntoView({ block: 'center', behavior: 'instant' })`);
    let point;
    await until(async () => {
      point = await evaluate(`(() => {const el = ${node}; if (!el) return null;
        const box = el.getBoundingClientRect(); const x = box.x + box.width / 2; const y = box.y + box.height / 2;
        return el.contains(document.elementFromPoint(x, y)) ? { x, y } : null;})()`);
      return point;
    }, 'unobstructed button: ' + text);
    const { x, y } = point;
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', x, y, clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', x, y, clickCount: 1 });
  };
  const choose = async (label, value) => {
    await until(() => evaluate(`Boolean(${input(label)})`), label);
    await evaluate(`(() => {const el = ${input(label)}; el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('change', { bubbles: true }));})()`);
  };
  const type = async (label, value) => {
    await until(() => evaluate(`Boolean(${input(label)})`), label);
    await evaluate(`(${input(label)}).focus()`);
    await send('Input.insertText', { text: value });
  };
  const viewport = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
  const open = async (hash, heading) => {
    await send('Page.navigate', { url: origin + hash });
    await visibleText(heading);
  };
  const horizontal = async () => {
    const [wide, viewportWidth] = await evaluate('[document.documentElement.scrollWidth, window.innerWidth]');
    assert(wide <= viewportWidth + 1, `Horizontal overflow: ${wide}px at ${viewportWidth}px`);
    assert.equal(await evaluate("document.querySelectorAll('main').length"), 1);
  };
  async function readProgress() {
    return evaluate("JSON.parse(localStorage.getItem('viet_sentence_first_v1'))");
  }

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }));
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
      if (!localStorage.getItem('__viet_test_seed')) {
        localStorage.setItem('viet_journey_goal', 'work');
        localStorage.setItem('__viet_test_seed', '1');
      }
      window.SpeechRecognition = undefined;
      window.webkitSpeechRecognition = undefined;
      window.__testAudio = new Set();
      window.Audio = new Proxy(window.Audio, { construct(target, args) {
        const audio = Reflect.construct(target, args);
        window.__testAudio.add(audio);
        return audio;
      } });
    `,
  });
  await viewport(1365, 1000);
  await open('#/path', '打開短句課程');
  await click('打開短句課程');
  await visibleText('越語短句練習');
  await choose('每日練習時間', '5');
  await until(async () => (await readProgress())?.minutes === 5, 'plan duration saved');
  await click('安排並開始');
  await visibleText('學一句，再回想');
  await click('遮住例句，練習回想');
  await type('輸入越語', 'Chào buổi sáng');
  await click('送出對照');
  await visibleText('與參考答案相符');
  await until(async () => (await readProgress())?.cards?.['CORE-001']?.recall?.correct === 1, 'first recall saved');
  console.log('PASS: home entry, plan duration, first recall and storage.');
  await click('下一題');
  await click('播放');
  const clip = '/audio/' + audioManifest['Chào buổi sáng'];
  await until(() => responseUrls.some(url => url.endsWith(clip)), 'bundled material reaches audio player');
  await until(() => evaluate(`[...window.__testAudio].some(el => el.currentTime > 0 && el.currentSrc.endsWith(${JSON.stringify(clip)}))`), 'audio playback advances');
  console.log('PASS: model MP3 served and played with third-party requests blocked.');
  await click('早安。');
  await visibleText('與參考答案相符');
  await click('下一題');
  await visibleText('此瀏覽器沒有語音辨識');
  await type('辨識結果或輸入文字', 'Chào buổi sáng');
  await click('送出對照');
  await until(async () => (await readProgress())?.cards?.['CORE-001']?.recall?.correct === 2, 'typed fallback is recorded as recall');
  assert.equal((await readProgress()).cards['CORE-001'].speak, undefined);
  await click('下一題');
  await click('Chào');
  await click('buổi');
  await click('sáng');
  await click('對照排列');
  await click('下一題');
  await visibleText('這輪練習完成');

  await click('查看學習紀錄');
  await visibleText('核心 30 句');
  await visibleText('1 / 30');
  await visibleText('0 / 300');
  await click('30 天');
  await visibleText('近 30 天活動');
  await send('Page.reload');
  await visibleText('1 / 30');
  assert.equal(await evaluate("localStorage.getItem('viet_journey_goal')"), 'work');

  await open('#/sentences?view=daily', '快速複習搜尋結果');
  await type('搜尋中文或越文', 'ca phe sua da');
  await visibleText('1 句');
  await click('Cho em một ly cà phê sữa đá請給我一杯冰奶咖啡。');
  await click('慢速');
  const cafeClip = '/audio/' + audioManifest['Cho em một ly cà phê sữa đá'];
  await until(() => evaluate(`[...window.__testAudio].some(el => el.currentSrc.endsWith(${JSON.stringify(cafeClip)}) && el.currentTime > 0 && el.playbackRate === 0.72)`), 'new café clip plays at slow speed');
  await click('收藏');
  await until(async () => (await readProgress())?.favorites['DAILY-121'], 'favorite persisted');
  await click('快速複習搜尋結果');
  await click('翻面看答案');
  await click('回到單元');
  await visibleText('1 句');

  await open('#/sentences?view=training', '詞塊排序');
  await click('聽寫');
  await click('開始聽寫');
  await type('輸入越語', 'Chao buoi sang');
  await click('送出對照');
  await visibleText('與參考答案不同，可以再試一次');
  await until(async () => (await readProgress())?.cards?.['CORE-001']?.listen?.lastCorrect === false, 'dictation mistake is collected');
  await open('#/sentences?view=core&sentence=CORE-013', '請給我一杯冰奶咖啡。');
  await click('跟讀');
  await click('第 2 段');
  await choose('播放速度', '0.8');
  await click('播放');
  await until(() => evaluate("[...window.__testAudio].some(el => el.currentTime > 0 && el.playbackRate === 0.8)"), 'shadow segment plays at chosen speed');
  await click('我已跟讀');
  await until(async () => (await readProgress())?.cards?.['CORE-013']?.speak?.attempts === 1, 'shadowing is recorded');
  await click('練習');
  await click('句型生成');
  await click('改成否定');
  await type('你的越文', 'Em không muốn đi bộ sáng mai');
  await click('對照造句');
  await visibleText('與參考答案相符。');

  await open('#/sentences?view=dialog', '餐廳點餐');
  await choose('對話情境', '1');
  await visibleText('點一杯冰奶咖啡。');
  for (let turn = 0; turn < 3; turn++) {
    await click('看示範');
    await click(turn < 2 ? '下一輪' : '完成對話');
  }
  await visibleText('完成 咖啡店');
  await until(async () => (await readProgress())?.scenes.cafe === 1, 'dialogue completion saved');

  await viewport(390, 844);
  await open('#/sentences?view=core&sentence=CORE-013', '核心句型');
  await horizontal();
  await evaluate("document.documentElement.dataset.theme = 'dark'");
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.sentence-first')).getPropertyValue('--sf-surface').trim()"), '#202b26');
  await viewport(320, 750);
  await horizontal();
  await viewport(768, 1024);
  await horizontal();
  await viewport(1365, 1000);
  await horizontal();
  await evaluate("document.querySelector('.sf-core select').focus()");
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  assert.equal(await evaluate("document.activeElement.textContent.trim()"), '已收藏');
  assert.equal(await evaluate("document.activeElement.matches(':focus-visible')"), true);
  if (process.env.VIET_BROWSER_SCREENSHOT) {
    const screenshot = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(process.env.VIET_BROWSER_SCREENSHOT, Buffer.from(screenshot.data, 'base64'));
  }
  await open('#/library', '越語教材庫');
  assert.equal(pageErrors.length, 0, JSON.stringify(pageErrors));
  console.log('PASS: new learner journey, local audio, text fallback, persistence, search and favorites, flashcards, patterns, dialogue, keyboard, light/dark and four viewport widths.');
} finally {
  chrome.kill();
  await server.close();
  if (dirname(profile) === temporaryRoot && basename(profile).startsWith('viet-sentence-browser-')) {
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }); } catch { /* Chrome can hold profile files briefly. */ }
  }
}
