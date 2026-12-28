/* What is taken from the Bandai-Namco-Research-Motiondataset (see capture.js). A dance is one long tape, danced in pieces (the runs in 43-choreo.js): beat b of the tape is at second t0 + b * 60 / bpm of the file.
   from, to: beats · yaw: degrees to turn the whole take · look: how much of the turned-away head comes back to the audience · floor: which part of the lowest feet is the floor· way: how much of the slow travel stays */
module.exports = [
  { id: 's', file: 'dance-short_normal', t0: .27, bpm: 129.6, from: 26, to: 136, way: .5 },
  { id: 'l', file: 'dance-long_normal', t0: 0, bpm: 91.5, from: 34, to: 64.5, way: .6 },
  { id: 'm', file: 'dance-long_normal', t0: 0, bpm: 91.5, from: 74, to: 205.5, way: .45 },
  /* standing about: one beat = one second */
  { id: 'idle1', file: 'guide_feminine', f: [0, 299] }, { id: 'idle2', file: 'guide_musical', f: [0, 200] }, { id: 'idle3', file: 'guide_masculinity', f: [0, 151] }, { id: 'idle4', file: 'guide_proud', f: [0, 112] }, { id: 'idle5', file: 'guide_happy', f: [0, 104] },
  { id: 'greet', file: 'respond_normal', f: [2, 105] }, { id: 'greet2', file: 'byebye_normal', f: [2, 120] },
  { id: 'win1', file: 'byebye_active', f: [0, 224] }, { id: 'win2', file: 'byebye_happy', f: [10, 215] }, { id: 'win3', file: 'byebye_musical', f: [0, 156] },
  { id: 'lose1', file: 'byebye_sad', f: [20, 233] }, { id: 'lose2', file: 'guide_tired', f: [0, 81] }, { id: 'lose3', file: 'bow_sad', f: [40, 220] }
];
