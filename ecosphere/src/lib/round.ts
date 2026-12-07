// SVG coordinates rounded to 3 decimals so server and browser print the same number
// (their sin/cos can differ in the last digit, which React reports as a hydration mismatch).
export const r3 = (n: number) => Math.round(n * 1000) / 1000;
