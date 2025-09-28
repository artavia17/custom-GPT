import React, { useState } from 'react';
import { X, Upload } from 'lucide-react';
import { CustomGPT } from '../types';
import './CreateGPTModal.css';

interface CreateGPTModalProps {
  onClose: () => void;
  onSubmit: (gpt: Omit<CustomGPT, 'id' | 'createdAt'>) => void;
}

const CreateGPTModal: React.FC<CreateGPTModalProps> = ({ onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    instructions: '',
    model: 'gpt-4',
    capabilities: [] as string[],
    icon: '',
  });

  const [newCapability, setNewCapability] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.description.trim()) return;

    onSubmit({
      name: formData.name,
      description: formData.description,
      instructions: formData.instructions,
      model: formData.model,
      capabilities: formData.capabilities,
      icon: formData.icon,
    });
  };

  const addCapability = () => {
    if (newCapability.trim() && !formData.capabilities.includes(newCapability.trim())) {
      setFormData(prev => ({
        ...prev,
        capabilities: [...prev.capabilities, newCapability.trim()]
      }));
      setNewCapability('');
    }
  };

  const removeCapability = (capability: string) => {
    setFormData(prev => ({
      ...prev,
      capabilities: prev.capabilities.filter(c => c !== capability)
    }));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addCapability();
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="create-gpt-modal apple-card">
        <div className="modal-header">
          <h2>Crear nuevo GPT</h2>
          <button className="close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-section">
            <h3>Información básica</h3>

            <div className="form-group">
              <label htmlFor="name">Nombre *</label>
              <input
                id="name"
                type="text"
                className="apple-input"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Ej: Asistente de Marketing"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="description">Descripción *</label>
              <textarea
                id="description"
                className="apple-input"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Describe brevemente qué hace tu GPT..."
                rows={3}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="model">Modelo</label>
              <select
                id="model"
                className="apple-input"
                value={formData.model}
                onChange={(e) => setFormData(prev => ({ ...prev, model: e.target.value }))}
              >
                <option value="gpt-4">GPT-4</option>
                <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                <option value="claude-3">Claude 3</option>
              </select>
            </div>
          </div>

          <div className="form-section">
            <h3>Configuración avanzada</h3>

            <div className="form-group">
              <label htmlFor="instructions">Instrucciones del sistema</label>
              <textarea
                id="instructions"
                className="apple-input"
                value={formData.instructions}
                onChange={(e) => setFormData(prev => ({ ...prev, instructions: e.target.value }))}
                placeholder="Describe cómo debe comportarse tu GPT, su personalidad, estilo de respuesta, etc..."
                rows={5}
              />
            </div>

            <div className="form-group">
              <label>Capacidades</label>
              <div className="capabilities-input">
                <input
                  type="text"
                  className="apple-input"
                  value={newCapability}
                  onChange={(e) => setNewCapability(e.target.value)}
                  onKeyDown={handleKeyPress}
                  placeholder="Añadir capacidad..."
                />
                <button
                  type="button"
                  className="apple-button secondary"
                  onClick={addCapability}
                >
                  Añadir
                </button>
              </div>

              {formData.capabilities.length > 0 && (
                <div className="capabilities-list">
                  {formData.capabilities.map((capability, index) => (
                    <span key={index} className="capability-chip">
                      {capability}
                      <button
                        type="button"
                        onClick={() => removeCapability(capability)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="form-group">
              <label>Icono (opcional)</label>
              <div className="icon-upload">
                <button type="button" className="upload-btn apple-button secondary">
                  <Upload size={16} />
                  Subir icono
                </button>
                <span className="upload-hint">PNG, JPG hasta 2MB</span>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="apple-button secondary"
              onClick={onClose}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="apple-button"
              disabled={!formData.name.trim() || !formData.description.trim()}
            >
              Crear GPT
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateGPTModal;