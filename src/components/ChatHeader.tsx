import React from 'react';
import ModelSelector from './ModelSelector';
import './ChatHeader.css';

interface ChatHeaderProps {
  title: string;
  model: string;
  onModelChange: (model: string) => void;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({ title, model, onModelChange }) => {

  return (
    <header className="chat-header">
      <div className="header-left">
        <h1 className="chat-title">{title}</h1>
        <div className="header-model-selector">
          <ModelSelector
            selectedModel={model}
            onModelChange={onModelChange}
          />
        </div>
      </div>

    </header>
  );
};

export default ChatHeader;