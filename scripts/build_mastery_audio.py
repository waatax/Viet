"""Record the seven-stage course with edge-tts (needs edge-tts>=7.3.1, ffmpeg on PATH).

  python scripts/build_mastery_audio.py          create missing clips, safe to rerun

The speech service limits the number of requests, so several texts share one request.
They are cut apart in the silence between them, using the word timings it returns.
Unused clips are listed, never deleted.
"""
import asyncio
import hashlib
import json
from pathlib import Path
import re
import subprocess
import tempfile

import edge_tts

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / 'public/audio/mastery'
OUTPUT = ROOT / 'src/data/mastery/audio.json'
VOICES = {'f': ('vi-VN-HoaiMyNeural', '+0Hz'), 'm': ('vi-VN-NamMinhNeural', '+0Hz')}
# The male voice is sometimes down on the service side. A lowered female voice keeps speakers apart.
FALLBACK = ('vi-VN-HoaiMyNeural', '-28Hz')


async def speak(text, voice, attempts=8):
    for attempt in range(attempts):
        try:
            audio, words = b'', []
            stream = edge_tts.Communicate(text, voice[0], rate='-6%', pitch=voice[1], boundary='WordBoundary').stream()
            async for part in stream:
                if part['type'] == 'audio':
                    audio += part['data']
                else:
                    start = part['offset'] / 1e7
                    words.append((start, start + part['duration'] / 1e7, part['text']))
            return audio, words
        except Exception:
            await asyncio.sleep(1 + attempt)
    return None, []


def clip_path(text, voice):
    name = hashlib.sha256(f'{"|".join(VOICES[voice])}|{text}'.encode()).hexdigest()[:16] + '.mp3'
    return AUDIO / name


def ready(path):
    return path.is_file() and path.stat().st_size > 1000


letters = lambda text: re.sub(r'[\W_]', '', text).lower()


def locate(texts, words):
    """Start and end seconds of each text, or None when the timings do not match the texts."""
    spans, at = [], 0
    for text in texts:
        target, heard, first = letters(text), '', at
        while at < len(words) and len(heard) < len(target):
            heard += letters(words[at][2])
            at += 1
        if heard != target:
            return None
        spans.append((words[first][0], words[at - 1][1]))
    return spans if at == len(words) else None


def cut(source, start, end, target):
    part = target.with_suffix('.part.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{start:.3f}', '-t', f'{end - start:.3f}', '-i', str(source),
                    '-ac', '1', '-b:a', '48k', str(part)], check=True)
    part.replace(target)


async def record(gate, texts, voice):
    async with gate:
        audio, words = await speak('\n\n'.join(texts), VOICES[voice])
    spans = audio and locate(texts, words)
    if not spans:
        if len(texts) > 1:
            half = len(texts) // 2
            await asyncio.gather(record(gate, texts[:half], voice), record(gate, texts[half:], voice))
        elif audio:
            clip_path(texts[0], voice).write_bytes(audio)
        return
    with tempfile.TemporaryDirectory() as folder:
        source = Path(folder) / 'batch.mp3'
        source.write_bytes(audio)
        for index, (start, end) in enumerate(spans):
            before = spans[index - 1][1] if index else 0
            after = spans[index + 1][0] if index + 1 < len(spans) else end + 1
            await asyncio.to_thread(cut, source, max((before + start) / 2, start - 0.12),
                                    min((end + after) / 2, end + 0.35), clip_path(texts[index], voice))
    print(f'{len(texts)} clips cut', flush=True)


async def main():
    texts = json.loads(subprocess.check_output(
        ['node', 'scripts/test_mastery.mjs', '--texts'], cwd=ROOT, encoding='utf-8'))
    AUDIO.mkdir(parents=True, exist_ok=True)
    if not (await speak('Xin chào.', VOICES['m'], 4))[0]:
        print('Male voice unavailable, using the lowered female voice.', flush=True)
        VOICES['m'] = FALLBACK
    batches = []
    for voice in VOICES:
        waiting = [text for text, kind in texts if kind == voice and not ready(clip_path(text, voice))]
        while waiting:
            size = 0
            batch = []
            while waiting and len(batch) < 12 and (not batch or size + len(waiting[0]) < 900):
                size += len(waiting[0])
                batch.append(waiting.pop(0))
            batches.append((batch, voice))
    print(f'{sum(len(batch) for batch, _ in batches)} clips in {len(batches)} requests', flush=True)
    gate = asyncio.Semaphore(4)
    await asyncio.gather(*(record(gate, batch, voice) for batch, voice in batches))
    missing = [text for text, voice in texts if not ready(clip_path(text, voice))]
    if missing:
        raise SystemExit(f'{len(missing)} of {len(texts)} clips missing, run again: {missing[:5]}')
    files = {text: f'mastery/{clip_path(text, voice).name}' for text, voice in texts}
    OUTPUT.write_text(json.dumps(files, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    used = {Path(name).name for name in files.values()}
    unused = [path.name for path in AUDIO.glob('*.mp3') if path.name not in used]
    size = sum(path.stat().st_size for path in AUDIO.glob('*.mp3')) / 1e6
    print(f'{len(files)} clips, {size:.1f} MB, unused: {unused}')


asyncio.run(main())
