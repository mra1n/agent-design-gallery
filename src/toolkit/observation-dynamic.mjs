// Conservative cache eligibility hint: code that reads the clock or randomness
// can render differently between runs. Quoted copy is not code.
export function observationDynamicCode(code) {
  return /\b(?:(?:Date\s*\.\s*now|Math\s*\.\s*random)\s*\(|(?:new\s+)?Date\s*\()/.test(code.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""'));
}
