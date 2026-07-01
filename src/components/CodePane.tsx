import React, { useMemo, useRef } from 'react';

interface CodePaneProps {
  title: string;
  value: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  placeholder?: string;
  actions?: React.ReactNode;
}

const CodePane: React.FC<CodePaneProps> = ({ title, value, onChange, readOnly, placeholder, actions }) => {
  const gutterRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const lineCount = useMemo(() => Math.max(value.split('\n').length, 1), [value]);

  const syncScroll = () => {
    if (gutterRef.current && taRef.current) {
      gutterRef.current.scrollTop = taRef.current.scrollTop;
    }
  };

  return (
    <div className={`code-pane ${readOnly ? 'code-pane-readonly' : ''}`}>
      <div className="code-pane-header">
        <span className="code-pane-title">{title}</span>
        <div className="code-pane-actions">{actions}</div>
      </div>
      <div className="code-pane-body">
        <div className="code-gutter" ref={gutterRef} aria-hidden="true">
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i} className="code-gutter-line">{i + 1}</div>
          ))}
        </div>
        <textarea
          ref={taRef}
          className="code-textarea"
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          onScroll={syncScroll}
          readOnly={readOnly}
          spellCheck={false}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          placeholder={placeholder}
        />
      </div>
    </div>
  );
};

export default CodePane;
