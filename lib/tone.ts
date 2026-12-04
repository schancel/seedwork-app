/**
 * The tone gate. Words that make a pastor's, a mentor's or a neighbour's screen read as a pressure
 * campaign, as staff jargon, as a register of names, or as acting on an official's instruction.
 * Milestone and task titles are relabelled (lib/seed-facts); the simulated demo history is run
 * through this gate when it is built (lib/import-history), so a demo voice or note that fails it
 * never reaches a screen. Tests hold every screen's data to the same gate.
 */
export const OFF_TONE = /escalat|delegation|media note|named and dated|louder demand|cultivator|people power|the way the province said|province (said|told|says)/i;

export function offTone(text: string): boolean {
  return OFF_TONE.test(text);
}
