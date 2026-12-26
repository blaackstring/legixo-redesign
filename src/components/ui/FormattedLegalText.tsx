import React from 'react';

/**
 * Lightweight, zero-dependency formatter for legal AI demo responses:
 * renders **bold**, `inline code`, numbered/bulleted lists, and paragraphs cleanly.
 */
export function FormattedLegalText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const renderInline = (line: string, keyPrefix: string): React.ReactNode[] => {
    const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
    return tokens.map((tok, i) => {
      if (tok.startsWith('**') && tok.endsWith('**')) {
        return (
          <strong key={`${keyPrefix}-${i}`} className="font-semibold text-ink-primary">
            {renderInline(tok.slice(2, -2), `${keyPrefix}-b${i}`)}
          </strong>
        );
      }
      if (tok.startsWith('`') && tok.endsWith('`')) {
        return (
          <code
            key={`${keyPrefix}-${i}`}
            className="code-id rounded bg-surface-subtle px-1 py-0.5 text-[11px] text-ink-primary"
          >
            {tok.slice(1, -1)}
          </code>
        );
      }
      if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
        return (
          <em key={`${keyPrefix}-${i}`} className="italic text-ink-primary">
            {tok.slice(1, -1)}
          </em>
        );
      }
      return <React.Fragment key={`${keyPrefix}-${i}`}>{tok}</React.Fragment>;
    });
  };

  const blocks = text.split(/\n\n+/);

  return (
    <div className={className}>
      {blocks.map((block, bIdx) => {
        const lines = block.split('\n').filter((l) => l.trim().length > 0);
        const isBulletList = lines.every((l) => /^[-•]\s+/.test(l.trim()));

        if (isBulletList) {
          return (
            <ul key={bIdx} className="list-disc space-y-1.5 pl-4">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInline(line.trim().replace(/^[-•]\s+/, ''), `${bIdx}-${lIdx}`)}</li>
              ))}
            </ul>
          );
        }

        return (
          <p key={bIdx}>
            {lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {lIdx > 0 && <br />}
                {renderInline(line, `${bIdx}-${lIdx}`)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
