import React, { useState } from 'react';
import { Plus, Settings, Play, Trash2, Edit3 } from 'lucide-react';
import CreateGPTModal from '../components/CreateGPTModal';
import { CustomGPT } from '../types';
import './GPTsPage.css';

const GPTsPage: React.FC = () => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [customGPTs, setCustomGPTs] = useState<CustomGPT[]>([
    {
      id: '1',
      name: 'Asistente de Código',
      description: 'Especializado en ayuda con programación y desarrollo de software',
      instructions: 'Eres un experto programador que ayuda con código, debugging y mejores prácticas.',
      model: 'gpt-4',
      capabilities: ['Programación', 'Debugging', 'Code Review'],
      createdAt: new Date('2024-01-15'),
    },
    {
      id: '2',
      name: 'Escritor Creativo',
      description: 'Ayuda con escritura creativa, historias y contenido literario',
      instructions: 'Eres un escritor creativo que ayuda a desarrollar historias, personajes y narrativas.',
      model: 'gpt-4',
      capabilities: ['Escritura', 'Creatividad', 'Narrativa'],
      createdAt: new Date('2024-01-10'),
    },
  ]);

  const handleCreateGPT = (gptData: Omit<CustomGPT, 'id' | 'createdAt'>) => {
    const newGPT: CustomGPT = {
      ...gptData,
      id: Date.now().toString(),
      createdAt: new Date(),
    };
    setCustomGPTs([...customGPTs, newGPT]);
    setShowCreateModal(false);
  };

  const handleDeleteGPT = (id: string) => {
    setCustomGPTs(customGPTs.filter(gpt => gpt.id !== id));
  };

  return (
    <div className="gpts-page">
      <div className="gpts-header">
        <div className="header-content">
          <h1>Mis GPTs</h1>
          <p>Crea y gestiona tus asistentes de IA personalizados</p>
        </div>
        <button
          className="create-gpt-btn apple-button"
          onClick={() => setShowCreateModal(true)}
        >
          <Plus size={16} />
          Crear GPT
        </button>
      </div>

      <div className="gpts-grid">
        {customGPTs.map((gpt) => (
          <div key={gpt.id} className="gpt-card apple-card">
            <div className="gpt-card-header">
              <div className="gpt-avatar">
                {gpt.icon || gpt.name.charAt(0)}
              </div>
              <div className="gpt-card-actions">
                <button className="card-action-btn" title="Configurar">
                  <Settings size={16} />
                </button>
                <button className="card-action-btn" title="Editar">
                  <Edit3 size={16} />
                </button>
                <button
                  className="card-action-btn delete-btn"
                  title="Eliminar"
                  onClick={() => handleDeleteGPT(gpt.id)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            <div className="gpt-card-content">
              <h3 className="gpt-name">{gpt.name}</h3>
              <p className="gpt-description">{gpt.description}</p>

              <div className="gpt-capabilities">
                {gpt.capabilities.slice(0, 3).map((capability, index) => (
                  <span key={index} className="capability-tag">
                    {capability}
                  </span>
                ))}
                {gpt.capabilities.length > 3 && (
                  <span className="capability-tag more">
                    +{gpt.capabilities.length - 3}
                  </span>
                )}
              </div>

              <div className="gpt-meta">
                <span className="gpt-model">Modelo: {gpt.model}</span>
                <span className="gpt-created">
                  Creado: {gpt.createdAt.toLocaleDateString('es-ES')}
                </span>
              </div>
            </div>

            <div className="gpt-card-footer">
              <button className="use-gpt-btn apple-button">
                <Play size={14} />
                Usar GPT
              </button>
            </div>
          </div>
        ))}

        <div className="create-gpt-card" onClick={() => setShowCreateModal(true)}>
          <div className="create-gpt-content">
            <div className="create-gpt-icon">
              <Plus size={32} />
            </div>
            <h3>Crear nuevo GPT</h3>
            <p>Diseña un asistente personalizado para tus necesidades específicas</p>
          </div>
        </div>
      </div>

      {showCreateModal && (
        <CreateGPTModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateGPT}
        />
      )}
    </div>
  );
};

export default GPTsPage;