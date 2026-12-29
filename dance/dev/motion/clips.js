/* What is taken from the Bandai-Namco-Research-Motiondataset and from the CMU Graphics Lab Motion Capture Database (see capture.js). A dance is one long tape, danced in pieces (the runs in 43-choreo.js): beat b of the tape is at second t0 + b * 60 / bpm of the file.
   from, to: beats · yaw: degrees to turn the whole take · look: how much of the turned-away head comes back to the audience · floor: which part of the lowest feet is the floor· way: how much of the slow travel stays · beats: hundredths of a second at which the beats of a CMU take fall (see cmu.js) · more: goes into moves-b.bin, which is fetched after the first page */
module.exports = [
  { id: 's', file: 'dance-short_normal', t0: .27, bpm: 129.6, from: 26, to: 136, way: .5 },
  { id: 'l', file: 'dance-long_normal', t0: 0, bpm: 91.5, from: 34, to: 64.5, way: .6 },
  { id: 'm', file: 'dance-long_normal', t0: 0, bpm: 91.5, from: 74, to: 205.5, way: .45 },
  /* standing about: one beat = one second */
  { id: 'idle1', file: 'guide_feminine', f: [0, 299] }, { id: 'idle2', file: 'guide_musical', f: [0, 200] }, { id: 'idle3', file: 'guide_masculinity', f: [0, 151] }, { id: 'idle4', file: 'guide_proud', f: [0, 112] }, { id: 'idle5', file: 'guide_happy', f: [0, 104] },
  { id: 'greet', file: 'respond_normal', f: [2, 105] }, { id: 'greet2', file: 'byebye_normal', f: [2, 120] },
  { id: 'win1', file: 'byebye_active', f: [0, 224] }, { id: 'win2', file: 'byebye_happy', f: [10, 215] }, { id: 'win3', file: 'byebye_musical', f: [0, 156] },
  { id: 'lose1', file: 'byebye_sad', f: [20, 233] }, { id: 'lose2', file: 'guide_tired', f: [0, 81] }, { id: 'lose3', file: 'bow_sad', f: [40, 220] },
  /* CMU, subject 94 */
  { id: 'a', file: '94_12', bpm: 101, from: 0, to: 57, yaw: 180, way: .2, more: 1, beats: [195,259,321,372,431,490,548,601,659,717,771,826,883,948,1007,1078,1136,1191,1252,1308,1366,1421,1476,1538,1598,1659,1719,1776,1836,1894,1951,2006,2068,2135,2195,2270,2322,2380,2445,2500,2559,2618,2678,2734,2798,2866,2918,2968,3031,3092,3148,3211,3265,3319,3377,3433,3500,3569] },
  { id: 'b', file: '94_06', bpm: 117, from: 0, to: 33, yaw: 180, way: .3, more: 1, beats: [60,112,166,222,277,336,389,440,490,535,585,632,682,737,785,835,882,932,982,1032,1081,1137,1187,1236,1281,1327,1373,1422,1473,1525,1574,1627,1684,1746] },
  { id: 'c', file: '94_02', bpm: 97, from: 0, to: 42, yaw: 180, way: .25, more: 1, beats: [72,135,193,250,316,370,426,495,551,612,671,728,792,848,908,971,1033,1096,1156,1212,1268,1329,1390,1468,1532,1602,1658,1705,1758,1818,1877,1935,1996,2061,2128,2192,2258,2331,2402,2475,2539,2604,2672] },
  { id: 'd', file: '94_11', bpm: 97, from: 0, to: 28, yaw: 180, way: .3, more: 1, beats: [10,81,152,226,286,341,398,457,515,576,639,706,771,830,887,943,1000,1058,1116,1182,1247,1320,1383,1444,1506,1566,1623,1685,1748] },
  { id: 'e', file: '94_11', bpm: 97, from: 0, to: 25, yaw: 180, way: .25, more: 1, beats: [2425,2485,2538,2590,2656,2712,2779,2849,2921,2991,3048,3107,3162,3221,3278,3337,3395,3451,3510,3567,3619,3679,3738,3802,3868,3930] },
  { id: 'f', file: '94_04', bpm: 98, from: 0, to: 41, yaw: 180, way: .2, more: 1, beats: [9,73,138,202,268,322,374,445,508,572,633,701,761,827,881,948,1003,1070,1137,1195,1256,1310,1367,1422,1482,1546,1603,1663,1728,1785,1847,1905,1963,2022,2084,2142,2204,2262,2328,2391,2451,2509] }
];
