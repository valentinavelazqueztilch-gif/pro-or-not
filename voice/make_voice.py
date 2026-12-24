"""Announcer lines for Pro or Not? -> voice/out/<lang>_<key>.mp3 (edge-tts), then voice/voice.js (base64)."""
import asyncio, base64, json, pathlib, subprocess, edge_tts
here = pathlib.Path(__file__).parent; out = here / 'out'; out.mkdir(exist_ok=True)
VOICE = {'es': ('es-US-AlonsoNeural', '+6%', '-2Hz'), 'en': ('en-US-AndrewNeural', '+6%', '-2Hz')}
LINES = {
 'start':  ('¡Arranca la prueba!', 'The tryout starts now!'),
 'r1': ('Prueba uno. Reflejos.', 'Test one. Reflexes.'),
 'r2': ('Prueba dos. Puntería.', 'Test two. Aim.'),
 'r3': ('Prueba tres. Memoria.', 'Test three. Memory.'),
 'r4': ('¡Ronda final!', 'Final round!'),
 'c3': ('Tres.', 'Three.'), 'c2': ('Dos.', 'Two.'), 'c1': ('Uno.', 'One.'), 'go': ('¡Ya!', 'Go!'),
 'bull': ('¡Al centro!', 'Bullseye!'), 'bull2': ('¡Justo en el centro!', 'Dead center!'),
 'fast': ('¡Rapidísimo!', 'Lightning fast!'),
 'x2': ('¡Racha por dos!', 'Double streak!'), 'x3': ('¡Racha por tres! ¡Imparable!', 'Triple streak! Unstoppable!'),
 'gold': ('¡Blancos dorados!', 'Golden targets!'), 'trap': ('¡Uy, trampa!', 'Oops, a trap!'),
 'last': ('¡Últimos segundos!', 'Last seconds!'), 'faster': ('¡Más rápido!', 'Faster!'),
 'play': ('¡Qué jugada!', 'What a play!'),
 'signed': ('¡Fichaje confirmado! ¡Ya es parte del equipo!', 'Signing confirmed! Welcome to the team!'),
 'beatpro': ('¡Le ganaste al pro!', 'You beat the pro!'),
 'close': ('¡Casi! Te faltó muy poco.', 'So close! Just a little more.'),
 'again': ('¡Buen intento! ¿Otra más?', 'Nice try! One more?'),
 'winner': ('¡Tenemos ganador!', 'We have a winner!'),
 'dare': ('¿Te animás a ganarle al pro?', 'Think you can beat the pro?'),
}
async def main():
    for key, pair in LINES.items():
        for lang, text in zip(('es', 'en'), pair):
            mp3 = out / f'{lang}_{key}.mp3'
            if mp3.exists() and mp3.stat().st_size > 1500: continue
            v, rate, pitch = VOICE[lang]
            for attempt in range(8):
                try:
                    await edge_tts.Communicate(text, v, rate=rate, pitch=pitch).save(str(mp3))
                    if mp3.stat().st_size > 1500: break
                    raise RuntimeError('empty')
                except Exception as e:
                    print('retry', lang, key, e); mp3.unlink(missing_ok=True); await asyncio.sleep(2 + attempt * 2)
    data = {}
    for mp3 in sorted(out.glob('*.mp3')):
        small = out / ('s_' + mp3.name.replace('.mp3', '.m4a'))
        # mono 22 kHz AAC, leading/trailing silence trimmed
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(mp3), '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse',
                        '-ac', '1', '-ar', '22050', '-c:a', 'aac', '-b:a', '40k', str(small)], check=True)
        data[mp3.stem] = base64.b64encode(small.read_bytes()).decode()
    js = 'window.PON_VOICE=' + json.dumps(data) + ';'
    pass
    (here / 'voice.js').write_text(js)
    print(len(data), 'clips', len(js), 'bytes')
asyncio.run(main())
