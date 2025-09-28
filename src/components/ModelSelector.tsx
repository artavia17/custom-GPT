import React, { useState, useEffect } from 'react';
import { ChevronDown, Check, Loader } from 'lucide-react';
import { OpenAIService, OpenAIModel } from '../services/openai';
import './ModelSelector.css';

interface ModelSelectorProps {
  selectedModel: string;
  onModelChange: (model: string) => void;
}

interface ModelInfo {
  id: string;
  name: string;
  description: string;
  category: string;
}

const ModelSelector: React.FC<ModelSelectorProps> = ({ selectedModel, onModelChange }) => {
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const loadModels = async () => {
      try {
        setLoading(true);
        const openaiModels = await OpenAIService.getModels();

        const modelInfos: ModelInfo[] = openaiModels.map((model: OpenAIModel) => ({
          id: model.id,
          name: formatModelName(model.id),
          description: getModelDescription(model.id),
          category: 'OpenAI'
        }));

        setModels(modelInfos);

        // Si no hay modelo seleccionado, seleccionar el primero disponible
        if (!selectedModel && modelInfos.length > 0) {
          const defaultModel = modelInfos.find(m => m.id.includes('gpt-4o')) ||
                              modelInfos.find(m => m.id.includes('gpt-4-turbo')) ||
                              modelInfos[0];
          onModelChange(defaultModel.id);
        }
      } catch (error) {
        console.error('Error loading models:', error);
        // Fallback a modelos predefinidos modernos
        const fallbackModels = [
          {
            id: 'gpt-4o',
            name: 'GPT-4o',
            description: 'Modelo multimodal más avanzado y rápido',
            category: 'OpenAI'
          },
          {
            id: 'gpt-4-turbo',
            name: 'GPT-4 Turbo',
            description: 'Modelo más rápido de GPT-4 con conocimiento actualizado',
            category: 'OpenAI'
          },
          {
            id: 'o1-preview',
            name: 'o1-preview',
            description: 'Modelo de razonamiento avanzado',
            category: 'OpenAI'
          },
          {
            id: 'dall-e-3',
            name: 'DALL-E 3',
            description: 'Generador de imágenes más avanzado',
            category: 'OpenAI'
          }
        ];
        setModels(fallbackModels);
        if (!selectedModel) {
          onModelChange('gpt-4o');
        }
      } finally {
        setLoading(false);
      }
    };

    loadModels();
  }, [selectedModel, onModelChange]);

  const formatModelName = (modelId: string): string => {
    if (modelId.includes('o1-preview')) return 'o1-preview';
    if (modelId.includes('o1-mini')) return 'o1-mini';
    if (modelId.includes('gpt-4o-mini')) return 'GPT-4o mini';
    if (modelId.includes('gpt-4o')) return 'GPT-4o';
    if (modelId.includes('gpt-4-turbo-preview')) return 'GPT-4 Turbo Preview';
    if (modelId.includes('gpt-4-turbo')) return 'GPT-4 Turbo';
    if (modelId.includes('gpt-4-vision-preview')) return 'GPT-4 Vision Preview';
    if (modelId.includes('gpt-4-vision')) return 'GPT-4 Vision';
    if (modelId.includes('gpt-4') && !modelId.includes('turbo') && !modelId.includes('vision')) return 'GPT-4';
    if (modelId.includes('dall-e-3')) return 'DALL-E 3';
    if (modelId.includes('dall-e-2')) return 'DALL-E 2';
    return modelId.charAt(0).toUpperCase() + modelId.slice(1).replace(/-/g, ' ');
  };

  const getModelDescription = (modelId: string): string => {
    if (modelId.includes('o1-preview')) return 'Modelo de razonamiento avanzado para problemas complejos';
    if (modelId.includes('o1-mini')) return 'Versión más rápida del modelo de razonamiento o1';
    if (modelId.includes('gpt-4o-mini')) return 'Versión eficiente y rápida de GPT-4o';
    if (modelId.includes('gpt-4o')) return 'Modelo multimodal más avanzado con visión y audio';
    if (modelId.includes('gpt-4-turbo')) return 'Más rápido que GPT-4, con conocimiento actualizado';
    if (modelId.includes('gpt-4-vision')) return 'GPT-4 con capacidades de visión para imágenes';
    if (modelId.includes('gpt-4') && !modelId.includes('turbo') && !modelId.includes('vision')) return 'Modelo inteligente y capaz de cuarta generación';
    if (modelId.includes('dall-e-3')) return 'Generador de imágenes más avanzado y creativo';
    if (modelId.includes('dall-e-2')) return 'Generador de imágenes rápido y confiable';
    return 'Modelo avanzado de OpenAI';
  };

  const selectedModelData = models.find(m => m.id === selectedModel);

  const handleModelSelect = (modelId: string) => {
    onModelChange(modelId);
    setIsOpen(false);
  };

  if (loading) {
    return (
      <div className="model-selector">
        <div className="model-trigger loading">
          <div className="model-info">
            <span className="model-name">Cargando modelos...</span>
          </div>
          <Loader size={16} className="spinner" />
        </div>
      </div>
    );
  }

  return (
    <div className="model-selector">
      <button
        className="model-trigger"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="model-info">
          <span className="model-name">{selectedModelData?.name || 'Seleccionar modelo'}</span>
        </div>
        <ChevronDown size={16} className={`chevron ${isOpen ? 'open' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div className="model-backdrop" onClick={() => setIsOpen(false)} />
          <div className="model-dropdown apple-card">
            <div className="model-dropdown-header">
              <h3>Seleccionar modelo</h3>
              <p>Elige el modelo de IA que mejor se adapte a tu tarea</p>
            </div>

            <div className="model-list">
              {models.map((model) => (
                <button
                  key={model.id}
                  className={`model-option ${selectedModel === model.id ? 'selected' : ''}`}
                  onClick={() => handleModelSelect(model.id)}
                >
                  <div className="model-option-content">
                    <div className="model-option-info">
                      <span className="model-option-name">{model.name}</span>
                    </div>
                  </div>
                  {selectedModel === model.id && (
                    <Check size={16} className="check-icon" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ModelSelector;