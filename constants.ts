import { HanziData } from './types';

export const BACKEND_URL = "https://script.google.com/macros/s/AKfycbysOYhQz3NFOyxSwa5t_mHId0hCZdt57nfmbZuOupjbGYdy8AsiON2UQfZXnBOFPATT/exec";

// Embedded subset for immediate functionality (Make Me A Hanzi attribution applied in UI)
export const DEMO_HANZI_DATA: Record<string, HanziData> = {
  '一': {
    char: '一',
    pinyin: 'yī',
    meaning: 'one; single; a (article)',
    radical: '一',
    strokeCount: 1,
    level: 1,
    strokes: [
      "M 183 555 c 15 -18 43 -26 73 -24 c 185 8 369 8 554 0 c 36 -2 81 -8 101 27 c 7 13 -2 33 -10 44 c -19 25 -64 24 -94 25 c -203 1 -407 1 -610 -1 c -26 0 -77 8 -77 -40 c 0 -18 36 -22 63 -31"
    ]
  },
  '二': {
    char: '二',
    pinyin: 'èr',
    meaning: 'two; 2',
    radical: '二',
    strokeCount: 2,
    level: 1,
    strokes: [
      "M 269 369 c 18 -18 46 -24 74 -22 c 125 7 251 8 376 0 c 25 -2 55 -6 68 17 c 6 9 -1 25 -6 33 c -16 23 -51 22 -75 23 c -139 1 -278 1 -417 0 c -25 0 -70 8 -70 -34 c 0 -13 25 -16 50 -17",
      "M 173 709 c 23 -19 55 -25 89 -22 c 195 9 391 10 586 0 c 41 -2 94 -8 110 35 c 5 13 -6 31 -14 41 c -20 25 -61 24 -89 25 c -221 3 -443 3 -664 0 c -27 0 -81 9 -81 -43 c 0 -18 37 -24 63 -36"
    ]
  },
  '人': {
    char: '人',
    pinyin: 'rén',
    meaning: 'man; person; people',
    radical: '人',
    strokeCount: 2,
    level: 1,
    strokes: [
      "M 508 191 c 9 10 8 38 4 58 c -18 108 -67 207 -134 294 c -51 67 -114 125 -188 171 c -20 12 -46 22 -50 -9 c -3 -21 17 -30 31 -42 c 87 -71 157 -160 204 -263 c 26 -58 43 -119 50 -182 c 1 -11 7 -32 24 -36 c 22 -6 45 3 59 9",
      "M 533 277 c 8 10 13 29 11 46 c -2 27 2 54 8 80 c 27 108 92 201 178 274 c 49 42 108 73 170 94 c 21 7 42 22 55 -1 c 7 -12 -6 -23 -14 -32 c -49 -55 -109 -101 -171 -141 c -71 -46 -133 -106 -181 -176 c -13 -19 -36 -51 -56 -44"
    ]
  },
  '大': {
    char: '大',
    pinyin: 'dà',
    meaning: 'big; huge; large',
    radical: '大',
    strokeCount: 3,
    level: 1,
    strokes: [
      "M 166 384 c 18 -19 50 -25 80 -23 c 195 10 390 12 585 1 c 36 -2 81 -8 100 28 c 6 12 -2 31 -10 41 c -19 25 -61 24 -89 25 c -213 4 -427 3 -640 0 c -27 0 -80 9 -80 -42 c 0 -15 28 -19 54 -30",
      "M 515 158 c 12 11 10 33 6 52 c -18 136 -67 264 -145 375 c -60 86 -138 159 -229 216 c -20 12 -45 22 -49 -8 c -3 -22 17 -32 32 -43 c 84 -61 154 -136 211 -223 c 63 -97 101 -207 108 -323 c 1 -11 7 -32 23 -36 c 15 -4 28 -7 43 -10",
      "M 503 400 c 15 14 30 29 42 46 c 48 68 101 133 162 191 c 56 53 120 95 191 124 c 19 8 40 18 53 -5 c 7 -12 -5 -23 -12 -33 c -93 -122 -206 -227 -336 -313 c -27 -18 -66 -22 -100 -10"
    ]
  }
};