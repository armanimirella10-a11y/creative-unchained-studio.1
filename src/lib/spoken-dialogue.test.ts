import { describe, expect, it } from "vitest";
import { extractSpokenDialogue } from "./spoken-dialogue";

describe("extractSpokenDialogue", () => {
  it("reads only Matsumi's quoted speech, without scene narration", () => {
    expect(extractSpokenDialogue('*Matsumi sorriu.* "Oi, tudo bem?" *Ele se aproximou.* "Que bom te ver."'))
      .toBe("Oi, tudo bem? Que bom te ver.");
  });

  it("supports curly and guillemet quotes in their original order", () => {
    expect(extractSpokenDialogue('Ele disse: “Estou aqui.” Depois: «Vamos conversar?»'))
      .toBe("Estou aqui. Vamos conversar?");
  });

  it("never falls back to reading narration when there are no complete quotes", () => {
    expect(extractSpokenDialogue('*Matsumi acenou em silêncio.*')).toBe("");
    expect(extractSpokenDialogue('Ele começou: "Oi')).toBe("");
  });

  it("cleans dialogue formatting and keeps Brazilian Portuguese punctuation", () => {
    expect(extractSpokenDialogue('“ **Você** está\n bem? ” "" "Sim, tô!"'))
      .toBe("Você está bem? Sim, tô!");
  });
});