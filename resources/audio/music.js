// Bass, fifth, and upper chord tones. All MIDI pitches use C major pentatonic.
const chords = {
  C: [48, 55, 64, 67],
  Gsus2: [43, 50, 62, 69],
  Am7: [45, 52, 60, 67],
  Dsus2: [50, 57, 64, 69],
};

function arrange({bpm, bars, volume = 1, introBeats = 0}) {
  const beats = bars.flatMap(([chord, melody]) => {
    const [root, fifth, lower, upper] = chords[chord];
    // Bass on beats one and three, with soft chord plucks between beats.
    const accompaniment = [
      [root, 0, .95, .22],
      [lower, 1.5, .45, .095], [upper, 1.5, .4, .07],
      [fifth, 2, .75, .17],
      [lower, 3.5, .45, .075], [upper, 3.5, .4, .06],
    ];
    const bar = [[], [], [], []];
    for (const [pitch, offset, duration, gain = .26] of [...melody, ...accompaniment]) {
      const beat = Math.floor(offset);
      bar[beat].push([pitch, offset - beat, duration, gain * volume]);
    }
    return bar;
  });
  return {bpm, beats, introBeats};
}

// Melody notes specify MIDI pitch, start and length in beats, and optional gain.
export const musicTracks = {
  christmasSetup: {url: new URL("./christmas-login.mp3", import.meta.url).href},
  setup: arrange({
    bpm: 92,
    bars: [
      ["C", [[76, 0, .72], [79, 1, .6], [81, 1.75, .64, .23], [79, 2.5, .95]]],
      ["Gsus2", [[74, 0, .9], [76, 1.5, .55, .23], [79, 2, .68], [76, 3, .62]]],
      ["Am7", [[76, 0, .72], [79, 1, .6], [81, 1.75, .64, .23], [84, 2.5, 1.1, .24]]],
      ["Gsus2", [[81, 0, .75], [79, 1, .67], [74, 2, 1.45]]],
      ["C", [[76, 0, .72], [79, 1, .6], [84, 1.75, .64, .23], [79, 2.5, .95]]],
      ["Am7", [[81, 0, .9], [79, 1.5, .55, .23], [76, 2, .68], [72, 3, .62]]],
      ["Gsus2", [[74, 0, .7], [76, .75, .57, .23], [79, 1.5, .78], [74, 3, .65]]],
      ["C", [[76, 0, .68], [74, 1, .65, .23], [72, 2, 1.5]]],
    ],
  }),
  game: arrange({
    bpm: 94,
    bars: [
      ["C", [[72, 0, .72], [76, .75, .55, .23], [79, 1.5, .98], [81, 3, .65, .23]]],
      ["Am7", [[79, 0, .85], [76, 1.5, .52, .23], [72, 2, .8], [76, 3.25, .63, .22]]],
      ["Dsus2", [[74, 0, .72], [76, .75, .55, .23], [81, 1.5, .98], [79, 3, .65, .23]]],
      ["Gsus2", [[74, 0, .85], [76, 1.5, .52, .23], [79, 2, 1.45]]],
      ["C", [[72, 0, .72], [76, .75, .55, .23], [79, 1.5, .85], [84, 2.5, .9, .24]]],
      ["Am7", [[81, 0, .85], [79, 1.5, .52, .23], [76, 2, .8], [72, 3.25, .63, .22]]],
      ["Dsus2", [[74, 0, .72], [76, .75, .55, .23], [81, 1.5, .84], [76, 2.5, .78]]],
      ["Gsus2", [[79, 0, .85], [76, 1.5, .52, .23], [74, 2, 1.4]]],
    ],
  }),
  summary: arrange({
    bpm: 88,
    volume: .75,
    introBeats: 2, // Leave room for the finale cue.
    bars: [
      ["C", [[76, 0, .9], [79, 1.5, .65], [84, 2.5, 1.2, .24]]],
      ["Am7", [[81, 0, .85], [79, 1.5, .65, .23], [76, 2.5, 1.05]]],
      ["Gsus2", [[74, 0, .75], [76, 1, .55, .23], [79, 1.75, .8], [74, 3, .75, .23]]],
      ["C", [[76, 0, .85], [74, 1.5, .55, .22], [72, 2, 1.6]]],
    ],
  }),
};
