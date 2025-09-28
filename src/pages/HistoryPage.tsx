import React, { useState } from 'react';
import { Search, Calendar, MoreHorizontal, Trash2, Edit3, Share } from 'lucide-react';
import { Chat } from '../types';
import './HistoryPage.css';

const HistoryPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBy, setFilterBy] = useState('all');
  const [sortBy, setSortBy] = useState('recent');

  const [chats] = useState<Chat[]>([
    {
      id: '1',
      title: 'Proyecto React con TypeScript',
      messages: [
        {
          id: '1',
          content: 'Ayúdame a crear un proyecto React con TypeScript',
          role: 'user',
          timestamp: new Date('2024-01-20T10:30:00'),
        },
        {
          id: '2',
          content: 'Por supuesto, te ayudo a crear un proyecto React con TypeScript...',
          role: 'assistant',
          timestamp: new Date('2024-01-20T10:31:00'),
        },
      ],
      model: 'gpt-4',
      createdAt: new Date('2024-01-20T10:30:00'),
      updatedAt: new Date('2024-01-20T11:45:00'),
    },
    {
      id: '2',
      title: 'Diseño de interfaz Apple',
      messages: [
        {
          id: '3',
          content: 'Quiero crear una interfaz con estilo Apple',
          role: 'user',
          timestamp: new Date('2024-01-19T14:20:00'),
        },
      ],
      model: 'gpt-4',
      createdAt: new Date('2024-01-19T14:20:00'),
      updatedAt: new Date('2024-01-19T15:30:00'),
    },
    {
      id: '3',
      title: 'Componentes React reutilizables',
      messages: [
        {
          id: '4',
          content: 'Cómo crear componentes React reutilizables',
          role: 'user',
          timestamp: new Date('2024-01-18T09:15:00'),
        },
      ],
      model: 'gpt-3.5-turbo',
      createdAt: new Date('2024-01-18T09:15:00'),
      updatedAt: new Date('2024-01-18T10:00:00'),
    },
    {
      id: '4',
      title: 'Optimización de rendimiento',
      messages: [
        {
          id: '5',
          content: 'Técnicas de optimización para React',
          role: 'user',
          timestamp: new Date('2024-01-17T16:45:00'),
        },
      ],
      model: 'gpt-4',
      createdAt: new Date('2024-01-17T16:45:00'),
      updatedAt: new Date('2024-01-17T17:30:00'),
    },
  ]);

  const filteredAndSortedChats = chats
    .filter(chat => {
      const matchesSearch = chat.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        chat.messages.some(msg => msg.content.toLowerCase().includes(searchTerm.toLowerCase()));

      if (filterBy === 'all') return matchesSearch;
      if (filterBy === 'gpt-4') return matchesSearch && chat.model === 'gpt-4';
      if (filterBy === 'gpt-3.5') return matchesSearch && chat.model === 'gpt-3.5-turbo';

      return matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'recent') return b.updatedAt.getTime() - a.updatedAt.getTime();
      if (sortBy === 'oldest') return a.updatedAt.getTime() - b.updatedAt.getTime();
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      return 0;
    });

  const formatDate = (date: Date) => {
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Hoy';
    if (diffDays === 1) return 'Ayer';
    if (diffDays < 7) return `Hace ${diffDays} días`;

    return date.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  };

  const getMessageCount = (chat: Chat) => {
    return chat.messages.length;
  };

  const getLastMessage = (chat: Chat) => {
    const lastMessage = chat.messages[chat.messages.length - 1];
    return lastMessage?.content.substring(0, 100) + (lastMessage?.content.length > 100 ? '...' : '');
  };

  return (
    <div className="history-page">
      <div className="history-header">
        <div className="header-content">
          <h1>Historial de conversaciones</h1>
          <p>Encuentra y gestiona todas tus conversaciones pasadas</p>
        </div>

        <div className="history-filters">
          <div className="search-bar">
            <Search size={16} />
            <input
              type="text"
              placeholder="Buscar conversaciones..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="apple-input"
            />
          </div>

          <div className="filter-controls">
            <select
              value={filterBy}
              onChange={(e) => setFilterBy(e.target.value)}
              className="apple-input filter-select"
            >
              <option value="all">Todos los modelos</option>
              <option value="gpt-4">GPT-4</option>
              <option value="gpt-3.5">GPT-3.5 Turbo</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="apple-input filter-select"
            >
              <option value="recent">Más recientes</option>
              <option value="oldest">Más antiguos</option>
              <option value="title">Por título</option>
            </select>
          </div>
        </div>
      </div>

      <div className="history-content">
        {filteredAndSortedChats.length === 0 ? (
          <div className="empty-state">
            <Calendar size={48} />
            <h3>No se encontraron conversaciones</h3>
            <p>
              {searchTerm
                ? 'Intenta con diferentes términos de búsqueda'
                : 'Tus conversaciones aparecerán aquí cuando comiences a chatear'
              }
            </p>
          </div>
        ) : (
          <div className="chat-grid">
            {filteredAndSortedChats.map((chat) => (
              <div key={chat.id} className="chat-card apple-card">
                <div className="chat-card-header">
                  <h3 className="chat-title">{chat.title}</h3>
                  <div className="chat-actions">
                    <button className="action-btn" title="Compartir">
                      <Share size={14} />
                    </button>
                    <button className="action-btn" title="Renombrar">
                      <Edit3 size={14} />
                    </button>
                    <button className="action-btn" title="Más opciones">
                      <MoreHorizontal size={14} />
                    </button>
                    <button className="action-btn delete-btn" title="Eliminar">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="chat-preview">
                  <p>{getLastMessage(chat)}</p>
                </div>

                <div className="chat-meta">
                  <div className="chat-info">
                    <span className="model-badge">{chat.model}</span>
                    <span className="message-count">
                      {getMessageCount(chat)} mensaje{getMessageCount(chat) !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <span className="chat-date">{formatDate(chat.updatedAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HistoryPage;