// Conservative cache eligibility hint: code that reads the clock or randomness
// can render differently between runs. Quoted copy is not code. Quotes match
// within one line, so an apostrophe in a comment or regex cannot hide code
// across a whole bundle.
export function observationDynamicCode(code) {
  return /__adgBuildDynamicReads\.(?:Date|Math\.random|performance\.(?:now|timeOrigin)|crypto\.(?:randomUUID|getRandomValues))/.test(code) || /\b(?:(?:Date\s*\.\s*now|Math\s*\.\s*random)\s*\(|(?:new\s+)?Date\s*\()/.test(code.replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, '""'));
}
