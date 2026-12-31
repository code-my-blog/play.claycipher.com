import katex from 'katex';
import { useMemo } from 'react';

interface MathTextProps {
  latex: string;
  displayMode?: boolean;
}

export function MathText({ latex, displayMode = false }: MathTextProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return latex;
    }
  }, [latex, displayMode]);

  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}
