import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { MessageSquare, History, Settings, Plus, Menu, X } from 'lucide-react';
import './Layout.css';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="layout">
      <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
        <div className="sidebar-header">
          <div className="logo">
            <MessageSquare size={24} />
            <span>ChatGPT</span>
          </div>
          <button className="sidebar-toggle" onClick={toggleSidebar}>
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {sidebarOpen && (
          <>
            <div className="new-chat-section">
              <NavLink to="/" className="new-chat-btn apple-button">
                <Plus size={16} />
                <span>Nueva conversación</span>
              </NavLink>
            </div>

            <nav className="sidebar-nav">
              <NavLink
                to="/history"
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <History size={18} />
                <span>Historial</span>
              </NavLink>

              <NavLink
                to="/gpts"
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <Settings size={18} />
                <span>Mis GPTs</span>
              </NavLink>
            </nav>

            <div className="recent-chats">
              <h3>Conversaciones recientes</h3>
              <div className="chat-list">
                <div className="chat-item">
                  <span>Proyecto React con TypeScript</span>
                  <button className="chat-options">⋯</button>
                </div>
                <div className="chat-item">
                  <span>Diseño Apple UI</span>
                  <button className="chat-options">⋯</button>
                </div>
                <div className="chat-item">
                  <span>Componentes React</span>
                  <button className="chat-options">⋯</button>
                </div>
              </div>
            </div>
          </>
        )}
      </aside>

      <main className="main-content">
        {children}
      </main>
    </div>
  );
};

export default Layout;