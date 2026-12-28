export type Verdict = "white" | "pale" | "color" | "unsure";
export interface WhiteCheckResult { verdict: Verdict; nearWhiteShare: number; L: number; C: number }
export function toLab(rgb: number[], gain?: number[]): [number, number, number];
export function whiteGain(rgb: number[]): number[] | null;
export function checkWhite(pixels: number[][], gain?: number[] | null): WhiteCheckResult;
