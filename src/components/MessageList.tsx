import React, { useEffect, useRef, useState } from 'react';
import { User, Bot, Copy, RotateCcw, Edit3, Trash2, Check, Download } from 'lucide-react';
import MarkdownRenderer from './MarkdownRenderer';
import { Message } from '../types';
import './MessageList.css';

interface MessageListProps {
  messages: Message[];
  isLoading: boolean;
  onEditMessage?: (messageId: string, newContent: string) => void;
  onDeleteMessage?: (messageId: string) => void;
  onRetryMessage?: (messageId: string) => void;
}

const MessageList: React.FC<MessageListProps> = ({ messages, isLoading, onEditMessage, onDeleteMessage, onRetryMessage }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState<string>('');

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const handleCopyMessage = async (messageId: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMessageId(messageId);
      setTimeout(() => setCopiedMessageId(null), 2000);
    } catch (error) {
      console.error('Error copying to clipboard:', error);
    }
  };

  const handleStartEdit = (messageId: string, content: string) => {
    setEditingMessageId(messageId);
    setEditingContent(content);
  };

  const handleSaveEdit = () => {
    if (editingMessageId && onEditMessage) {
      onEditMessage(editingMessageId, editingContent);
      setEditingMessageId(null);
      setEditingContent('');
    }
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setEditingContent('');
  };

  const handleDeleteMessage = (messageId: string) => {
    if (onDeleteMessage) {
      onDeleteMessage(messageId);
    }
  };

  const handleRetryMessage = (messageId: string) => {
    if (onRetryMessage) {
      onRetryMessage(messageId);
    }
  };

  const handleDownloadImage = (imageUrl: string, prompt: string) => {
    // Abrir la imagen en una nueva pestaña
    window.open(imageUrl, '_blank', 'noopener,noreferrer');
    console.log('🖼️ Imagen abierta en nueva pestaña');
  };

  return (
    <div className="message-list">
      {messages.map((message) => (
        <div key={message.id} className={`message ${message.role}`}>
          <div className="message-avatar">
            {message.role === 'user' ? (
              <User size={20} />
            ) : (
              <Bot size={20} />
            )}
          </div>

          <div className="message-content">
            <div className="message-header">
              <span className="message-role">
                {message.role === 'user' ? 'Tú' : 'ChatGPT'}
              </span>
              <span className="message-time">
                {formatTime(message.timestamp)}
              </span>
            </div>

            {message.attachments && message.attachments.length > 0 && (
              <div className="message-attachments">
                {message.attachments.map((file, index) => (
                  <div key={index} className="attachment">
                    <span>{file.name}</span>
                  </div>
                ))}
              </div>
            )}

            {message.attachedImages && message.attachedImages.length > 0 && (
              <div className="attached-images">
                {message.attachedImages.map((imageUrl, index) => (
                  <div key={index} className="attached-image">
                    <img
                      src={imageUrl}
                      alt={`Imagen adjunta ${index + 1}`}
                      className="user-attached-image"
                      onClick={() => window.open(imageUrl, '_blank')}
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="message-text">
              {editingMessageId === message.id ? (
                <div className="edit-message-container">
                  <textarea
                    value={editingContent}
                    onChange={(e) => setEditingContent(e.target.value)}
                    className="edit-textarea"
                    rows={3}
                  />
                  <div className="edit-actions">
                    <button className="save-btn" onClick={handleSaveEdit}>
                      Guardar
                    </button>
                    <button className="cancel-btn" onClick={handleCancelEdit}>
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : message.type === 'image' && message.imageUrl ? (
                <div className="image-message">
                  <div className="image-container">
                    <img
                      src={message.imageUrl}
                      alt={message.content}
                      className="generated-image"
                    />
                    <button
                      className="download-image-btn"
                      onClick={() => handleDownloadImage(message.imageUrl!, message.content)}
                      title="Abrir imagen en nueva pestaña"
                    >
                      <Download size={16} />
                    </button>
                  </div>
                  <p className="image-prompt">"{message.content}"</p>
                </div>
              ) : message.role === 'assistant' ? (
                <MarkdownRenderer content={message.content} />
              ) : (
                message.content
              )}
            </div>

            {message.role === 'assistant' && (
              <div className="message-actions">
                <button
                  className="action-btn"
                  title="Copiar"
                  onClick={() => handleCopyMessage(message.id, message.content)}
                >
                  {copiedMessageId === message.id ? <Check size={14} /> : <Copy size={14} />}
                </button>
                <button
                  className="action-btn"
                  title="Regenerar"
                  onClick={() => handleRetryMessage(message.id)}
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            )}

            {message.role === 'user' && (
              <div className="message-actions">
                <button
                  className="action-btn"
                  title="Copiar"
                  onClick={() => handleCopyMessage(message.id, message.content)}
                >
                  {copiedMessageId === message.id ? <Check size={14} /> : <Copy size={14} />}
                </button>
                <button
                  className="action-btn"
                  title="Editar"
                  onClick={() => handleStartEdit(message.id, message.content)}
                >
                  <Edit3 size={14} />
                </button>
                <button
                  className="action-btn"
                  title="Eliminar"
                  onClick={() => handleDeleteMessage(message.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      ))}

      {isLoading && (
        <div className="message assistant">
          <div className="message-avatar">
            <Bot size={20} />
          </div>
          <div className="message-content">
            <div className="message-header">
              <span className="message-role">ChatGPT</span>
            </div>
            <div className="typing-indicator">
              <div className="typing-dot"></div>
              <div className="typing-dot"></div>
              <div className="typing-dot"></div>
            </div>
          </div>
        </div>
      )}

      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessageList;