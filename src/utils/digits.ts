const ARABIC_INDIC_DIGIT_OFFSET = 0x0660;
const EXTENDED_ARABIC_INDIC_DIGIT_OFFSET = 0x06f0;

/**
 * Converts Arabic-Indic (٠-٩) and Eastern Arabic-Indic (۰-۹) digits to Western ASCII digits (0-9).
 */
export function normalizeDigits(value: string): string {
  return value.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (char) => {
    const code = char.charCodeAt(0);
    if (code >= EXTENDED_ARABIC_INDIC_DIGIT_OFFSET) {
      return String(code - EXTENDED_ARABIC_INDIC_DIGIT_OFFSET);
    }
    return String(code - ARABIC_INDIC_DIGIT_OFFSET);
  });
}
