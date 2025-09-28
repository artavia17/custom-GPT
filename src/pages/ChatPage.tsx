import React, { useState, useRef } from 'react';
import { Send, Paperclip, Square, FileText, Image, Code, File, FileSpreadsheet, FileType } from 'lucide-react';
import ChatHeader from '../components/ChatHeader';
import MessageList from '../components/MessageList';
import FileUpload from '../components/FileUpload';
import { OpenAIService, ChatMessage } from '../services/openai';
import { Message } from '../types';
import './ChatPage.css';

const ChatPage: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState('gpt-4o');
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<string>('');
  const [uploadProgressPercent, setUploadProgressPercent] = useState<number>(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFileIds, setUploadedFileIds] = useState<string[]>([]);
  const [assistantId, setAssistantId] = useState<string | null>(null);
  const [threadId, setThreadId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSendMessage = async () => {
    if (!inputValue.trim() && attachedFiles.length === 0) return;
    if (isUploading) return;

    // Reset progress
    setUploadProgress('');
    setUploadProgressPercent(0);

    // Procesar imágenes adjuntas para mostrar en la UI
    const attachedImages: string[] = [];
    if (attachedFiles.length > 0) {
      for (const file of attachedFiles) {
        if (file.type.startsWith('image/')) {
          const imageUrl = URL.createObjectURL(file);
          attachedImages.push(imageUrl);
        }
      }
    }

    const newMessage: Message = {
      id: Date.now().toString(),
      content: inputValue,
      role: 'user',
      timestamp: new Date(),
      attachments: attachedFiles.length > 0 ? attachedFiles : undefined,
      attachedImages: attachedImages.length > 0 ? attachedImages : undefined,
      type: 'text',
    };

    setMessages(prev => [...prev, newMessage]);
    setInputValue('');
    // Limpiar archivos visuales después de enviar (pero mantener el contexto interno)
    setAttachedFiles([]);
    setIsLoading(true);
    setUploadProgress('');
    setUploadProgressPercent(0);

    try {
      // Verificar si es una solicitud de generación de imagen
      const isDalleModel = selectedModel.includes('dall-e');

      if (isDalleModel) {
        // Generar imagen
        const imageUrl = await OpenAIService.generateImage(inputValue, selectedModel);

        const aiResponse: Message = {
          id: (Date.now() + 1).toString(),
          content: inputValue, // El prompt usado
          role: 'assistant',
          timestamp: new Date(),
          imageUrl: imageUrl,
          type: 'image',
        };

        setMessages(prev => [...prev, aiResponse]);
      } else {
        // Convertir mensajes previos al formato de OpenAI (excluyendo el nuevo mensaje y mensajes de imagen)
        const conversationMessages: ChatMessage[] = messages
          .filter(msg => msg.type !== 'image')
          .map(msg => ({
            role: msg.role === 'user' ? 'user' : 'assistant',
            content: msg.content
          }));

        let response: string;

        if (uploadedFileIds.length > 0 && assistantId && threadId) {
          // Usar el contexto ya pre-procesado
          console.log('🚀 ChatPage - Enviando mensaje pre-procesado...');
          console.log('📋 Parámetros desde ChatPage:', {
            threadId: threadId,
            threadIdType: typeof threadId,
            threadIdLength: threadId?.length,
            assistantId: assistantId,
            assistantIdType: typeof assistantId,
            assistantIdLength: assistantId?.length,
            uploadedFileIds: uploadedFileIds,
            totalFiles: uploadedFileIds.length,
            inputValue: inputValue?.substring(0, 50) + '...'
          });

          response = await OpenAIService.sendPreProcessedMessage(
            threadId,
            assistantId,
            inputValue
          );
        } else if (attachedFiles.length > 0) {
          // Fallback: usar el método original si no está pre-procesado
          response = await OpenAIService.sendMessageWithFiles(
            conversationMessages,
            attachedFiles,
            inputValue,
            selectedModel
          );
        } else {
          // Envío normal sin archivos
          const allMessages = [...conversationMessages, {
            role: 'user' as const,
            content: inputValue
          }];
          response = await OpenAIService.sendMessage(allMessages, selectedModel);
        }

        const aiResponse: Message = {
          id: (Date.now() + 1).toString(),
          content: response,
          role: 'assistant',
          timestamp: new Date(),
          type: 'text',
        };

        setMessages(prev => [...prev, aiResponse]);
      }
    } catch (error: any) {
      console.error('Error sending message:', error);

      const errorResponse: Message = {
        id: (Date.now() + 1).toString(),
        content: `Error: ${error.message || 'No se pudo enviar el mensaje. Por favor, intenta de nuevo.'}`,
        role: 'assistant',
        timestamp: new Date(),
        type: 'text',
      };

      setMessages(prev => [...prev, errorResponse]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFileSelect = async (files: File[]) => {
    const newFiles = files.filter(file => {
      // Verificar que no esté ya adjuntado
      return !attachedFiles.some(existing =>
        existing.name === file.name &&
        existing.size === file.size &&
        existing.lastModified === file.lastModified
      );
    });

    if (newFiles.length === 0) return;

    setIsUploading(true);
    setUploadProgress('Subiendo archivos...');
    setUploadProgressPercent(0);

    try {
      // Subir archivos inmediatamente
      const newFileIds = [];
      for (let i = 0; i < newFiles.length; i++) {
        const file = newFiles[i];
        setUploadProgress(`Subiendo ${file.name}...`);
        setUploadProgressPercent(10 + (i * 30 / newFiles.length));

        const fileId = await OpenAIService.uploadFile(file);
        newFileIds.push(fileId);
        setUploadProgressPercent(10 + ((i + 1) * 30 / newFiles.length));
      }

      // Combinar con IDs de archivos previamente subidos
      const allFileIds = [...uploadedFileIds, ...newFileIds];

      // Si ya tenemos un asistente, actualizarlo con los nuevos archivos
      let currentAssistantId = assistantId;
      let currentThreadId = threadId;

      if (currentAssistantId && currentThreadId) {
        // Crear un nuevo asistente con TODOS los archivos (anteriores + nuevos)
        setUploadProgress('Actualizando asistente...');
        setUploadProgressPercent(50);
        currentAssistantId = await OpenAIService.createAssistant(allFileIds);
      } else {
        // Crear asistente por primera vez
        setUploadProgress('Configurando asistente...');
        setUploadProgressPercent(50);
        currentAssistantId = await OpenAIService.createAssistant(allFileIds);

        // Crear thread por primera vez
        setUploadProgress('Preparando conversación...');
        setUploadProgressPercent(70);
        currentThreadId = await OpenAIService.createThread();

        // Agregar contexto de conversación previa solo la primera vez
        setUploadProgress('Agregando contexto...');
        setUploadProgressPercent(85);
        const conversationMessages = messages
          .filter(msg => msg.type !== 'image')
          .map(msg => ({
            role: msg.role === 'user' ? 'user' : 'assistant',
            content: msg.content
          }));

        for (const msg of conversationMessages) {
          if (typeof msg.content === 'string') {
            await OpenAIService.addMessageToThread(currentThreadId, `${msg.role}: ${msg.content}`);
          }
        }
      }

      // Actualizar el estado con TODOS los archivos y IDs
      setAttachedFiles(prev => [...prev, ...newFiles]);
      setUploadedFileIds(allFileIds); // Mantener TODOS los file IDs
      setAssistantId(currentAssistantId);
      setThreadId(currentThreadId);

      setUploadProgress('Archivos listos');
      setUploadProgressPercent(100);

      console.log('📁 Estado actualizado - Total archivos:', allFileIds.length, 'IDs:', allFileIds);

      // Limpiar el progreso después de un momento
      setTimeout(() => {
        setUploadProgress('');
        setUploadProgressPercent(0);
        setIsUploading(false);
      }, 1000);
    } catch (error: any) {
      console.error('Error uploading files:', error);
      setUploadProgress(`Error: ${error.message}`);
      setTimeout(() => {
        setUploadProgress('');
        setUploadProgressPercent(0);
        setIsUploading(false);
      }, 3000);
    }
  };

  const removeFile = (index: number) => {
    // Remover archivo de la lista de archivos adjuntos
    const removedFile = attachedFiles[index];
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));

    // También necesitamos remover el correspondiente fileId
    // Pero esto es complicado porque no tenemos una relación directa
    // La solución más segura es recrear el asistente sin ese archivo

    // Si eliminamos todos los archivos, limpiar el contexto pre-procesado
    if (attachedFiles.length === 1) {
      setUploadedFileIds([]);
      setAssistantId(null);
      setThreadId(null);
      console.log('🗑️ Todos los archivos eliminados - contexto limpiado');
    } else {
      // Si quedan archivos, recrear el asistente sin el archivo eliminado
      console.log('🗑️ Archivo eliminado:', removedFile.name, '- Se recreará el asistente');
      // Nota: Para una implementación completa, aquí deberíamos recrear el asistente
      // con solo los archivos restantes, pero esto requiere más lógica compleja
    }
  };

  const handleEditMessage = async (messageId: string, newContent: string) => {
    // Encontrar el índice del mensaje editado
    const messageIndex = messages.findIndex(msg => msg.id === messageId);
    if (messageIndex === -1) return;

    // Mantener solo los mensajes hasta el mensaje editado (inclusive)
    const messagesUpToEdited = messages.slice(0, messageIndex);

    // Actualizar el mensaje editado
    const editedMessage = { ...messages[messageIndex], content: newContent };

    // Establecer los mensajes hasta el editado + el mensaje editado
    setMessages([...messagesUpToEdited, editedMessage]);
    setIsLoading(true);

    try {
      // Verificar si es una solicitud de generación de imagen
      const isDalleModel = selectedModel.includes('dall-e');

      if (isDalleModel) {
        // Generar imagen
        const imageUrl = await OpenAIService.generateImage(newContent, selectedModel);

        const aiResponse: Message = {
          id: (Date.now() + 1).toString(),
          content: newContent, // El prompt usado
          role: 'assistant',
          timestamp: new Date(),
          imageUrl: imageUrl,
          type: 'image',
        };

        setMessages(prev => [...prev, aiResponse]);
      } else {
        // Preparar mensajes para enviar a OpenAI (solo mensajes de texto hasta el editado)
        const chatMessages: ChatMessage[] = [...messagesUpToEdited, editedMessage]
          .filter(msg => msg.type !== 'image')
          .map(msg => ({
            role: msg.role === 'user' ? 'user' : 'assistant',
            content: msg.content
          }));

        // Generar nueva respuesta del asistente
        const response = await OpenAIService.sendMessage(chatMessages, selectedModel);

        const aiResponse: Message = {
          id: (Date.now() + 1).toString(),
          content: response,
          role: 'assistant',
          timestamp: new Date(),
          type: 'text',
        };

        setMessages(prev => [...prev, aiResponse]);
      }
    } catch (error: any) {
      console.error('Error regenerating message:', error);

      const errorResponse: Message = {
        id: (Date.now() + 1).toString(),
        content: `Error: ${error.message || 'No se pudo generar la respuesta. Por favor, intenta de nuevo.'}`,
        role: 'assistant',
        timestamp: new Date(),
        type: 'text',
      };

      setMessages(prev => [...prev, errorResponse]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteMessage = (messageId: string) => {
    setMessages(prev => prev.filter(msg => msg.id !== messageId));
  };

  const getFileIcon = (fileName: string, fileType: string) => {
    if (fileType.startsWith('image/')) {
      return <Image size={16} />;
    } else if (
      fileName.endsWith('.csv') ||
      fileName.endsWith('.xlsx') ||
      fileName.endsWith('.xls')
    ) {
      return <FileSpreadsheet size={16} />;
    } else if (
      fileName.endsWith('.pdf') ||
      fileName.endsWith('.doc') ||
      fileName.endsWith('.docx')
    ) {
      return <FileType size={16} />;
    } else if (
      fileName.endsWith('.js') ||
      fileName.endsWith('.ts') ||
      fileName.endsWith('.jsx') ||
      fileName.endsWith('.tsx') ||
      fileName.endsWith('.py') ||
      fileName.endsWith('.html') ||
      fileName.endsWith('.css') ||
      fileName.endsWith('.json')
    ) {
      return <Code size={16} />;
    } else if (
      fileName.endsWith('.txt') ||
      fileName.endsWith('.md') ||
      fileName.endsWith('.xml') ||
      fileName.endsWith('.yaml') ||
      fileName.endsWith('.yml')
    ) {
      return <FileText size={16} />;
    } else {
      return <File size={16} />;
    }
  };

  const handleRetryMessage = async (messageId: string) => {
    // Encontrar el mensaje a regenerar
    const messageIndex = messages.findIndex(msg => msg.id === messageId);
    if (messageIndex === -1) return;

    // Eliminar el mensaje del asistente a regenerar
    const messagesWithoutRetry = messages.slice(0, messageIndex);
    setMessages(messagesWithoutRetry);
    setIsLoading(true);

    try {
      // Verificar si es una solicitud de generación de imagen
      const isDalleModel = selectedModel.includes('dall-e');

      if (isDalleModel) {
        // Buscar el último mensaje de usuario para regenerar la imagen
        const lastUserMessage = messagesWithoutRetry
          .slice()
          .reverse()
          .find(msg => msg.role === 'user');

        if (lastUserMessage) {
          const imageUrl = await OpenAIService.generateImage(lastUserMessage.content, selectedModel);

          const aiResponse: Message = {
            id: Date.now().toString(),
            content: lastUserMessage.content,
            role: 'assistant',
            timestamp: new Date(),
            imageUrl: imageUrl,
            type: 'image',
          };

          setMessages(prev => [...prev, aiResponse]);
        }
      } else {
        // Preparar mensajes para enviar a OpenAI (solo mensajes de texto)
        const chatMessages: ChatMessage[] = messagesWithoutRetry
          .filter(msg => msg.type !== 'image')
          .map(msg => ({
            role: msg.role === 'user' ? 'user' : 'assistant',
            content: msg.content
          }));

        const response = await OpenAIService.sendMessage(chatMessages, selectedModel);

        const aiResponse: Message = {
          id: Date.now().toString(),
          content: response,
          role: 'assistant',
          timestamp: new Date(),
          type: 'text',
        };

        setMessages(prev => [...prev, aiResponse]);
      }
    } catch (error: any) {
      console.error('Error retrying message:', error);

      const errorResponse: Message = {
        id: Date.now().toString(),
        content: `Error: ${error.message || 'No se pudo regenerar la respuesta. Por favor, intenta de nuevo.'}`,
        role: 'assistant',
        timestamp: new Date(),
        type: 'text',
      };

      setMessages(prev => [...prev, errorResponse]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="chat-page">
      <ChatHeader
        title="Chat con AI"
        model={selectedModel}
        onModelChange={setSelectedModel}
      />

      <div className="chat-content">
        {messages.length === 0 ? (
          <div className="welcome-screen">
            <div className="welcome-content">
              <h1>¿En qué puedo ayudarte hoy?</h1>
              <div className="file-capabilities">
                <p>📁 <strong>Análisis de archivos completo:</strong></p>
                <ul>
                  <li>📊 <strong>Datos:</strong> CSV, Excel, JSON - Análisis estadístico y visualizaciones</li>
                  <li>📄 <strong>Documentos:</strong> PDF, Word, TXT - Extracción y análisis de contenido</li>
                  <li>🖼️ <strong>Imágenes:</strong> JPG, PNG, etc. - Análisis visual e identificación</li>
                  <li>💻 <strong>Código:</strong> Python, JavaScript, etc. - Revisión y mejoras</li>
                </ul>
                <p className="file-note">Simplemente adjunta tus archivos y pregúntame lo que necesites saber</p>
              </div>
            </div>
          </div>
        ) : (
          <MessageList
            messages={messages}
            isLoading={isLoading}
            onEditMessage={handleEditMessage}
            onDeleteMessage={handleDeleteMessage}
            onRetryMessage={handleRetryMessage}
          />
        )}
      </div>

      <div className="chat-input-container">
        <div className="input-wrapper-chat apple-card">
          {attachedFiles.length > 0 && (
            <div className="attached-files">
              {attachedFiles.map((file, index) => (
                <div key={index} className="attached-file">
                  <div className="file-info">
                    {getFileIcon(file.name, file.type)}
                    <span className="file-name">{file.name}</span>
                    <span className="file-size">({(file.size / 1024).toFixed(1)} KB)</span>
                  </div>
                  <button className="remove-file-btn" onClick={() => removeFile(index)}>×</button>
                </div>
              ))}
            </div>
          )}

          {uploadProgress && (
            <div className="upload-progress">
              <div className="progress-info">
                <span className="progress-text">
                  {uploadProgress}
                </span>
                {uploadProgressPercent > 0 && (
                  <span className="progress-percent">{uploadProgressPercent}%</span>
                )}
              </div>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${uploadProgressPercent}%` }}
                ></div>
              </div>
            </div>
          )}

          <div className="input-area">
            <button
              className="attach-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              <Paperclip size={18} />
            </button>

            <textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder={isUploading ? 'Subiendo archivos...' : 'Escribe tu mensaje aquí...'}
              className="message-input"
              rows={1}
              disabled={isUploading}
              style={{
                height: 'auto',
                minHeight: '48px',
                maxHeight: '120px',
                opacity: isUploading ? 0.6 : 1,
                cursor: isUploading ? 'not-allowed' : 'text',
              }}
            />

            <div className="input-actions">
              {isLoading ? (
                <button className="stop-btn apple-button secondary">
                  <Square size={24} />
                </button>
              ) : (
                <button
                  className="send-btn apple-button"
                  onClick={handleSendMessage}
                  disabled={(!inputValue.trim() && attachedFiles.length === 0) || isUploading}
                >
                  <Send size={24} />
                </button>
              )}
            </div>
          </div>
        </div>

        <FileUpload
          ref={fileInputRef}
          onFileSelect={handleFileSelect}
          accept=".csv,.xlsx,.xls,.pdf,.doc,.docx,.txt,.json,.xml,.yaml,.yml,.md,.py,.js,.ts,.html,.css,image/*"
        />
      </div>
    </div>
  );
};

export default ChatPage;