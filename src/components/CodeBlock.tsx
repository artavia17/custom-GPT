import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import './CodeBlock.css';

interface CodeBlockProps {
  code: string;
  language: string;
  showLineNumbers?: boolean;
}

const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  language,
  showLineNumbers = true
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Error copying code:', error);
    }
  };

  // Mapear algunos nombres de lenguajes comunes
  const getLanguageName = (lang: string): string => {
    const languageMap: { [key: string]: string } = {
      'js': 'JavaScript',
      'javascript': 'JavaScript',
      'ts': 'TypeScript',
      'typescript': 'TypeScript',
      'tsx': 'TypeScript JSX',
      'jsx': 'JavaScript JSX',
      'py': 'Python',
      'python': 'Python',
      'java': 'Java',
      'cpp': 'C++',
      'c': 'C',
      'cs': 'C#',
      'php': 'PHP',
      'rb': 'Ruby',
      'ruby': 'Ruby',
      'go': 'Go',
      'rust': 'Rust',
      'sql': 'SQL',
      'html': 'HTML',
      'css': 'CSS',
      'scss': 'SCSS',
      'json': 'JSON',
      'xml': 'XML',
      'yaml': 'YAML',
      'yml': 'YAML',
      'bash': 'Bash',
      'shell': 'Shell',
      'sh': 'Shell',
      'powershell': 'PowerShell',
      'dockerfile': 'Dockerfile',
      'markdown': 'Markdown',
      'md': 'Markdown'
    };

    return languageMap[lang.toLowerCase()] || lang.toUpperCase();
  };

  // Función para agregar números de línea al código
  const addLineNumbers = (codeText: string): string[] => {
    return codeText.split('\n');
  };

  const lines = addLineNumbers(code);

  return (
    <div className="code-block-container">
      <div className="code-block-header">
        <div className="code-language-info">
          <span className="code-language-name">{getLanguageName(language)}</span>
          <span className="code-line-count">{lines.length} líneas</span>
        </div>
        <button
          className="code-copy-btn"
          onClick={handleCopy}
          title="Copiar código"
        >
          {copied ? (
            <>
              <Check size={14} />
              Copiado
            </>
          ) : (
            <>
              <Copy size={14} />
              Copiar
            </>
          )}
        </button>
      </div>

      <div className="code-block-content">
        <pre className="code-pre">
          <code className={`language-${language}`}>
            {showLineNumbers && (
              <div className="line-numbers">
                {lines.map((_, index) => (
                  <span key={index} className="line-number">
                    {index + 1}
                  </span>
                ))}
              </div>
            )}
            <div className="code-lines">
              {lines.map((line, index) => (
                <div key={index} className="code-line">
                  <span className="line-content">{line || ' '}</span>
                </div>
              ))}
            </div>
          </code>
        </pre>
      </div>
    </div>
  );
};

export default CodeBlock;