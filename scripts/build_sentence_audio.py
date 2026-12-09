"""Bundle model clips from the repository's existing Vietnamese TTS pipeline.

Run from the project root with Python 3 and Node.js. Inputs are repository lesson text.
The standard-library HTTP fallback is the one used by generate_dialogue_audio.py.
"""
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import subprocess
import time
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / 'public/audio'
OUTPUT = ROOT / 'src/data/sentenceFirstAudio.json'
EXISTING = json.loads((ROOT / 'src/data/audioManifest.json').read_text(encoding='utf-8'))
EXPORT = """
import { CORE_SENTENCES, DAILY_SENTENCES } from './src/data/sentenceFirst.js';
import { SENTENCE_DIALOGUES } from './src/data/sentenceFirstDialogues.js';
const entries = new Map();
const add = (vi, zh = '') => {
  if (!entries.has(vi)) entries.set(vi, zh.includes('？') && !vi.endsWith('?') ? vi + '?' : vi);
};
for (const row of DAILY_SENTENCES) {
  add(row.vi, row.zh);
  if (row.formal) add(row.formal, row.zh);
}
for (const row of CORE_SENTENCES) {
  row.chunks.forEach(chunk => add(chunk.vi));
  row.examples.forEach(example => add(example.vi, example.zh));
}
for (const scene of SENTENCE_DIALOGUES) scene.turns.forEach(turn => add(turn.vi));
console.log(JSON.stringify([...entries]));
"""


def bundle(entry):
    phrase, speech = entry
    variants = [speech, speech.lower(), phrase] if speech != phrase else [phrase, phrase + '.', phrase.lower(), phrase.lower() + '.']
    for variant in variants:
        filename = EXISTING.get(variant)
        if filename and (AUDIO / filename).is_file() and (AUDIO / filename).stat().st_size > 200:
            return phrase, filename

    hash_id = hashlib.sha256(speech.encode('utf-8')).hexdigest()[:16]
    filename = f'sentence-first/{hash_id}.mp3'
    path = AUDIO / filename
    if path.is_file() and path.stat().st_size > 200:
        return phrase, filename
    query = urlencode({'ie': 'UTF-8', 'client': 'tw-ob', 'tl': 'vi', 'q': speech})
    request = Request(f'https://translate.googleapis.com/translate_tts?{query}',
                      headers={'User-Agent': 'Mozilla/5.0'})
    for attempt in range(3):
        try:
            with urlopen(request, timeout=15) as response:
                audio = response.read()
                if response.headers.get_content_type() != 'audio/mpeg' or len(audio) <= 200:
                    raise ValueError('Missing MPEG audio')
            path.write_bytes(audio)
            time.sleep(0.2)
            return phrase, filename
        except (OSError, ValueError):
            if attempt < 2:
                time.sleep(0.75 * (attempt + 1))
    return phrase, None


def main():
    phrases = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', EXPORT], cwd=ROOT, encoding='utf-8'))
    (AUDIO / 'sentence-first').mkdir(exist_ok=True)
    manifest = {}
    missing = []
    with ThreadPoolExecutor(max_workers=4) as executor:
        for phrase, filename in executor.map(bundle, phrases):
            if filename:
                manifest[phrase] = filename
            else:
                missing.append(phrase)
    OUTPUT.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{len(manifest)}/{len(phrases)} model clips. Unavailable: {len(missing)}', flush=True)
    if missing:
        print(json.dumps(missing, ensure_ascii=True))
        raise SystemExit(1)


if __name__ == '__main__':
    main()

