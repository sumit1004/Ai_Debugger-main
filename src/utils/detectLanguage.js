const LANGUAGE_HINTS = [
  { id: "python", patterns: [/^\s*def\s+\w+/m, /^\s*import\s+\w+/m, /print\s*\(/] },
  { id: "javascript", patterns: [/console\.log/, /const\s+\w+\s*=/, /function\s*\(/, /=>\s*\{/] },
  { id: "typescript", patterns: [/:\s*string\b/, /interface\s+\w+/, /<[\w\s,]+>/] },
  { id: "java", patterns: [/public\s+class\s+\w+/, /System\.out\.println/] },
  { id: "c", patterns: [/#include\s*<stdio\.h>/, /int\s+main\s*\(/] },
  { id: "cpp", patterns: [/#include\s*<iostream>/, /std::/] },
  { id: "csharp", patterns: [/using\s+System;/, /namespace\s+\w+/] },
  { id: "go", patterns: [/package\s+main/, /func\s+main\s*\(/] },
  { id: "rust", patterns: [/fn\s+main\s*\(/, /let\s+mut\s+/] },
  { id: "php", patterns: [/<\?php/, /\$\w+\s*=/] },
  { id: "ruby", patterns: [/^\s*def\s+\w+/m, /puts\s+/] },
  { id: "html", patterns: [/<!DOCTYPE\s+html/i, /<html/i] },
  { id: "css", patterns: [/\.\w+\s*\{/, /@media\s/] },
  { id: "sql", patterns: [/SELECT\s+.+\s+FROM/i, /INSERT\s+INTO/i] }
];

export function detectLanguage(sourceCode = "") {
  if (!sourceCode.trim()) return "";
  for (const { id, patterns } of LANGUAGE_HINTS) {
    if (patterns.some((p) => p.test(sourceCode))) return id;
  }
  return "";
}
