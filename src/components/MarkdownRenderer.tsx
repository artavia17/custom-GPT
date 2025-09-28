import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import TableRenderer from './TableRenderer';
import CodeBlock from './CodeBlock';
import './MarkdownRenderer.css';

interface MarkdownRendererProps {
  content: string;
}

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {

  return (
    <div className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code: ({ className, children }: any) => {
            const match = /language-(\w+)/.exec(className || '');
            const language = match ? match[1] : 'text';
            const isBlock = match && className;

            if (isBlock) {
              const codeString = String(children).replace(/\n$/, '');
              return (
                <CodeBlock
                  code={codeString}
                  language={language}
                  showLineNumbers={true}
                />
              );
            }

            return (
              <code className="inline-code">
                {children}
              </code>
            );
          },
          blockquote: ({ children }: any) => (
            <blockquote className="custom-blockquote">{children}</blockquote>
          ),
          table: ({ children }: any) => (
            <TableRenderer>
              <table className="custom-table">{children}</table>
            </TableRenderer>
          ),
          h1: ({ children }: any) => (
            <h1 className="custom-h1">{children}</h1>
          ),
          h2: ({ children }: any) => (
            <h2 className="custom-h2">{children}</h2>
          ),
          h3: ({ children }: any) => (
            <h3 className="custom-h3">{children}</h3>
          ),
          ul: ({ children }: any) => (
            <ul className="custom-ul">{children}</ul>
          ),
          ol: ({ children }: any) => (
            <ol className="custom-ol">{children}</ol>
          ),
          li: ({ children }: any) => (
            <li className="custom-li">{children}</li>
          ),
          p: ({ children }: any) => (
            <p className="custom-p">{children}</p>
          ),
          a: ({ href, children }: any) => (
            <a
              href={href}
              className="custom-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownRenderer;