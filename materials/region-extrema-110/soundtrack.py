"""Original ambient score for the 90-second classroom film."""
import argparse
import wave
import numpy as np

parser = argparse.ArgumentParser()
parser.add_argument("output")
args = parser.parse_args()
rate, duration = 48000, 90
time = np.arange(rate * duration) / rate
audio = np.zeros((len(time), 2), dtype=np.float64)
chords = [(38, 50, 57, 64), (34, 53, 57, 62), (41, 48, 55, 57), (36, 52, 55, 62)]
for index, start in enumerate(range(0, 90, 10)):
    elapsed = time - start
    use = (elapsed >= 0) & (elapsed < 13)
    t = elapsed[use]
    envelope = np.minimum(1, t / 2.8) * np.minimum(1, (13 - t) / 3.2)
    for voice, note in enumerate(chords[index % len(chords)]):
        f = 440 * 2 ** ((note - 69) / 12)
        pad = np.sin(2*np.pi*f*t + .27*np.sin(t*(.33+voice*.09)))
        pad += .17*np.sin(2*np.pi*f*2*t + voice)
        strength = .018 if voice else .024
        for side in range(2):
            audio[use, side] += pad * envelope * strength * (1-.17*((voice+side)%2))
for index, start in enumerate([1.2, 10.1, 14.4, 18.7, 26.4, 35.1, 45.6, 54, 62.25, 67, 71, 75.2, 84.1, 87.2]):
    elapsed = time - start
    use = (elapsed >= 0) & (elapsed < 3.5)
    t = elapsed[use]
    note = [74, 69, 77, 72, 69, 76, 72, 81, 76, 77, 81, 74, 69, 74][index]
    f = 440 * 2 ** ((note - 69) / 12)
    bell = (np.sin(2*np.pi*f*t)+.12*np.sin(2*np.pi*f*2.01*t))*np.exp(-t*2.8)*np.minimum(1,t/.014)
    for side in range(2):
        audio[use, side] += bell*(.060 if (index+side)%2 else .047)
fade = np.minimum(1,time/1.2)*np.minimum(1,(duration-time)/2.7)
audio *= fade[:,None]
with wave.open(args.output, "wb") as wavefile:
    wavefile.setparams((2,2,rate,0,"NONE","not compressed"))
    wavefile.writeframes(np.clip(audio*32767,-32768,32767).astype("<i2").tobytes())
