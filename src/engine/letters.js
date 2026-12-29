// The characters NetHack would draw on a terminal, as Unicode. Its symbol sets were made for different machines, so what a
// character above 127 means depends on how the set in use says it is to be handled (include/sym.h).
const IBM = 1, DEC = 2, CURS = 3, MAC = 4, UTF8 = 5;
const CP437 = 'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■\u00a0';
const LOW = '\u0000☺☻♥♦♣♠•◘○◙♂♀♪♫☼►◄↕‼¶§▬↨↑↓→←∟↔▲▼';
const VT100 = '◆▒␉␌␍␊°±␤␋┘┐┌└┼⎺⎻─⎼⎽├┤┴┬│≤≥π≠£·';      // from ` to ~ in the DEC line drawing set
let mac = null;
export function letter(code, handling, utf32) {
  if (handling === UTF8 && utf32) return String.fromCodePoint(utf32);
  const c = code & 255;
  if (handling === DEC || handling === CURS) { if (c >= 0xe0 && c < 0xff) return VT100[c - 0xe0]; return c & 128 ? String.fromCharCode(c & 127) : c < 32 ? ' ' : String.fromCharCode(c); }
  if (c > 127) return handling === MAC ? (mac ||= new TextDecoder('macintosh')).decode(new Uint8Array([c])) : CP437[c - 128];
  return c > 31 && c < 127 ? String.fromCharCode(c) : (handling === IBM && LOW[c]) || ' ';
}

// The player's own colour for something (options glyph and S_...), as 0xrrggbb, or null.
const BASIC = [0x3a3f55, 0xc0392b, 0x2e9e4f, 0x9a6a35, 0x3563d0, 0xa8429f, 0x2a9aa6, 0xb8b4bc, 0x77737d, 0xf08a35, 0x7ad04a, 0xf3d24a, 0x6f9bf0, 0xe57cc0, 0x66d9dc, 0xf5f1ea];
export const customColor = (n) => (!n ? null : n & 0x1000000 ? BASIC[n & 15] : n & 0xffffff);
