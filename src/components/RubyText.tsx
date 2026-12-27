import React from 'react';

interface RubyTextProps {
  text: string;
  showPinyin: boolean;
  className?: string;
}

const RUBY_TOKEN_RE = /([\u4e00-\u9fff])\(([^)]+)\)/g;

/**
 * Strip pinyin annotations for plain text / TTS fallback.
 */
export function stripRuby(text: string): string {
  return text.replace(RUBY_TOKEN_RE, '$1');
}

/**
 * Render Chinese text with accurate tone-marked pinyin using semantic <ruby> elements.
 * Example input: "数(shǔ)一(yi)数(shǔ) 8 + 2 = 10！"
 */
export const RubyText: React.FC<RubyTextProps> = ({ text, showPinyin, className }) => {
  if (!showPinyin) {
    return <span className={className}>{stripRuby(text)}</span>;
  }

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  RUBY_TOKEN_RE.lastIndex = 0;
  while ((match = RUBY_TOKEN_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(<React.Fragment key={`t-${key++}`}>{text.slice(lastIndex, match.index)}</React.Fragment>);
    }
    const char = match[1];
    const pinyin = match[2];
    nodes.push(
      <ruby key={`r-${key++}`} className="ruby-char">
        {char}
        <rp>(</rp>
        <rt>{pinyin}</rt>
        <rp>)</rp>
      </ruby>
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(<React.Fragment key={`t-${key++}`}>{text.slice(lastIndex)}</React.Fragment>);
  }

  return <span className={`ruby-wrap ${className ?? ''}`.trim()}>{nodes}</span>;
};
