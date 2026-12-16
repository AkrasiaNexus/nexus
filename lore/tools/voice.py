"""Reads the walkthrough's lines and speaks them with Kokoro, one wav per line.

    python3 -I tools/voice.py <lines.json> <out dir> [voice]

Needs `pip install kokoro-onnx soundfile`. The model is ~350 MB and is cached outside the repo on
first run, so nothing this big is committed. Prints one JSON line: the wav and seconds of each line.
"""
import json
import os
import sys
import urllib.request

RELEASE = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
CACHE = os.path.expanduser('~/.cache/lore-voice')


def model(name):
    dest = os.path.join(CACHE, name)
    if not os.path.exists(dest):
        os.makedirs(CACHE, exist_ok=True)
        print(f'fetching {name}', file=sys.stderr)
        urllib.request.urlretrieve(RELEASE + name, dest + '.part')
        os.replace(dest + '.part', dest)
    return dest


def main(lines_file, out_dir, voice):
    from kokoro_onnx import Kokoro
    import soundfile as sf

    lines = json.load(open(lines_file, encoding='utf8'))
    kokoro = Kokoro(model('kokoro-v1.0.onnx'), model('voices-v1.0.bin'))
    os.makedirs(out_dir, exist_ok=True)
    said = []
    for n, line in enumerate(lines):
        audio, rate = kokoro.create(line, voice=voice, speed=1.0, lang='en-us')
        wav = os.path.join(out_dir, f'{n:02d}.wav')
        sf.write(wav, audio, rate)
        said.append({'wav': wav, 'seconds': round(len(audio) / rate, 3)})
    print(json.dumps({'voice': voice, 'said': said}))


if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'af_heart')
