/** Extract only quoted dialogue; narration must never reach either voice provider. */
export function extractSpokenDialogue(text: string): string {
  const dialogue: string[] = [];
  const quotes = /"([^"\n]*(?:\n[^"\n]*)*)"|“([^”]*)”|«([^»]*)»/g;
  for (const match of text.matchAll(quotes)) {
    const clean = (match[1] ?? match[2] ?? match[3] ?? "")
      .replace(/[*_#`>~]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (clean) dialogue.push(clean);
  }
  return dialogue.join(" ");
}