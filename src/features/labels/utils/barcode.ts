export interface Bars {
  /** 1 is a bar, 0 a gap, all of the same width. */
  modules: string;
  /** White space that scanners need on both sides together, in modules. */
  quiet: number;
}

const LEFT = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
/** Which of the left digits are turned round: this is how an EAN-13 writes its first digit. */
const FIRST = ['000000', '001011', '001101', '001110', '010011', '011001', '011100', '010101', '010110', '011010'];
const flip = (bits: string) => bits.replace(/\d/g, (bit) => (bit === '1' ? '0' : '1'));
const reverse = (bits: string) => [...bits].reverse().join('');
const digit = (text: string, i: number) => LEFT[Number(text[i])] ?? '';

/** The last digit of an EAN checks the others. */
function isEan(code: string) {
  if (!/^(\d{8}|\d{13})$/.test(code)) return false;
  return [...code].reverse().reduce((sum, one, i) => sum + Number(one) * (i % 2 ? 3 : 1), 0) % 10 === 0;
}

function ean(code: string): Bars {
  const half = code.length === 8 ? 4 : 6;
  const text = code.slice(-2 * half);
  const turned = half === 6 ? FIRST[Number(code[0])] ?? '' : '0000';
  const left = [...turned].map((turn, i) => (turn === '1' ? reverse(flip(digit(text, i))) : digit(text, i)));
  const right = Array.from({ length: half }, (_, i) => flip(digit(text, half + i)));
  return { modules: `101${left.join('')}01010${right.join('')}101`, quiet: half === 6 ? 18 : 14 };
}

/** Widths of bar, gap, bar, gap, bar, gap for each of the 106 signs of Code 128. */
export const SIGNS = `212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211
212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111
314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141
214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232`.split(/\s+/);
const STOP = '2331112';
const START_TEXT = 104;
const START_PAIRS = 105;
/** From pairs of digits to single signs. */
const TO_TEXT = 100;
const draw = (widths: string) => [...widths].map((width, i) => (i % 2 ? '0' : '1').repeat(Number(width))).join('');

/** Letters, digits and signs. Digits alone are written in pairs, which is shorter. */
function code128(code: string): Bars {
  const pairs = /^\d{4,}$/.test(code);
  const single = pairs ? code.slice(code.length - (code.length % 2)) : code;
  const text = [...single].map((one) => one.charCodeAt(0) - 32);
  const values = pairs ? [...(code.match(/\d\d/g) ?? []).map(Number), ...(single ? [TO_TEXT] : []), ...text] : text;
  const start = pairs ? START_PAIRS : START_TEXT;
  const check = values.reduce((sum, value, i) => sum + value * (i + 1), start) % 103;
  return { modules: [...[start, ...values, check].map((value) => SIGNS[value] ?? ''), STOP].map(draw).join(''), quiet: 20 };
}

/** Null: it has letters that no scanner reads. */
export function barsOf(code: string): Bars | null {
  // A UPC is an EAN that starts with 0.
  const full = /^\d{12}$/.test(code) ? `0${code}` : code;
  if (isEan(full)) return ean(full);
  return /^[ -~]+$/.test(code) ? code128(code) : null;
}
