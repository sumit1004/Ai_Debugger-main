const ERROR_PATTERNS = [
  /syntaxerror/i,
  /typeerror/i,
  /referenceerror/i,
  /cannot read propert/i,
  /undefined is not/i,
  /segmentation fault/i,
  /compilation failed/i,
  /error:/i
];

function cleanLine(line) {
  return line.replace(/^[\s#/*\-]+/, "").trim();
}

function firstMeaningfulLine(text) {
  if (!text) return "";
  const lines = text.split("\n").map(cleanLine).filter(Boolean);
  return lines[0] || "";
}

/**
 * Build a human-readable chat title from prompt, code, or error text.
 */
export function generateTitle({ prompt = "", sourceCode = "", displayText = "" }) {
  const combined = `${prompt}\n${displayText}\n${sourceCode}`.trim();

  for (const pattern of ERROR_PATTERNS) {
    const match = combined.match(pattern);
    if (match) {
      const line = firstMeaningfulLine(combined);
      const title = line.length > 48 ? `${line.slice(0, 48)}…` : line;
      if (title.length > 8) return title;
      return `Debug ${match[0].replace(/:$/i, "")}`;
    }
  }

  const fromPrompt = firstMeaningfulLine(prompt || displayText);
  if (fromPrompt && fromPrompt.length > 4 && !fromPrompt.startsWith("#include")) {
    return fromPrompt.length > 52 ? `${fromPrompt.slice(0, 52)}…` : fromPrompt;
  }

  const codeLine = firstMeaningfulLine(sourceCode);
  if (codeLine) {
    if (/function\s+(\w+)/i.test(codeLine)) {
      return `Fix ${codeLine.match(/function\s+(\w+)/i)[1]}()`;
    }
    if (/class\s+(\w+)/i.test(codeLine)) {
      return `Debug ${codeLine.match(/class\s+(\w+)/i)[1]}`;
    }
    if (/def\s+(\w+)/i.test(codeLine)) {
      return `Fix Python ${codeLine.match(/def\s+(\w+)/i)[1]}()`;
    }
    const short = codeLine.length > 52 ? `${codeLine.slice(0, 52)}…` : codeLine;
    return `Code: ${short}`;
  }

  return "Debug session";
}
