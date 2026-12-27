function inlineText(text) {
  return text.split(/(\*\*[^*]+\*\*)/).map((piece, index) =>
    piece.startsWith('**') && piece.endsWith('**') ? <strong key={index}>{piece.slice(2, -2)}</strong> : piece);
}

export default function ProductDescription({ text, className }) {
  const blocks = [];
  for (const line of (text || '').split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (/^\s*[-*]\s+/.test(line)) {
      if (!Array.isArray(blocks.at(-1))) blocks.push([]);
      blocks.at(-1).push(line.replace(/^\s*[-*]\s+/, ''));
    } else {
      blocks.push(line);
    }
  }
  return (
    <div className={className}>
      {blocks.map((part, index) => Array.isArray(part)
        ? <ul className="list-disc pl-5" key={index}>{part.map((line, i) => <li key={i}>{inlineText(line)}</li>)}</ul>
        : <p key={index}>{inlineText(part)}</p>)}
    </div>
  );
}
