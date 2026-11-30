import { CopyButton } from './CopyButton';

interface CodeBlockProps {
  code: string;
  language?: string;
  /** Show a copy button in the top-right corner (default true). */
  copyable?: boolean;
  /** Soft-wrap long lines instead of scrolling horizontally. */
  wrap?: boolean;
}

export function CodeBlock({ code, language, copyable = true, wrap = false }: CodeBlockProps) {
  return (
    <div className="relative my-3 overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900">
      {(language || copyable) && (
        <div className="flex items-center justify-between border-b border-gray-200 px-3 py-1.5 dark:border-gray-800">
          <span className="font-mono text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">
            {language || ''}
          </span>
          {copyable && <CopyButton text={code} />}
        </div>
      )}
      <pre
        className={`p-3 text-xs leading-relaxed sm:text-[13px] ${
          wrap ? 'whitespace-pre-wrap break-words' : 'overflow-x-auto'
        }`}
      >
        <code className="font-mono text-gray-800 dark:text-gray-200">{code}</code>
      </pre>
    </div>
  );
}
