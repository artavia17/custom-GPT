import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.REACT_APP_OPENAI_API_KEY || '',
  dangerouslyAllowBrowser: true, // Solo para desarrollo
});

export interface OpenAIModel {
  id: string;
  object: string;
  created: number;
  owned_by: string;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | Array<{
    type: 'text' | 'image_url';
    text?: string;
    image_url?: {
      url: string;
      detail?: 'low' | 'high' | 'auto';
    };
  }>;
}

export class OpenAIService {
  static async getModels(): Promise<OpenAIModel[]> {
    try {
      const response = await openai.models.list();

      // Filtrar y priorizar modelos relevantes
      const filteredModels = response.data
        .filter(model => {
          // Solo incluir modelos modernos (GPT-4+, DALL-E)
          return (
            model.id.includes('gpt-4') ||
            model.id.includes('o1') ||
            model.id.includes('dall-e')
          );
        })
        .sort((a, b) => {
          // Priorizar por relevancia
          const priority = (id: string) => {
            if (id.includes('o1-preview')) return 1;
            if (id.includes('o1-mini')) return 2;
            if (id.includes('gpt-4o')) return 3;
            if (id.includes('gpt-4-turbo')) return 4;
            if (id.includes('gpt-4') && !id.includes('vision')) return 5;
            if (id.includes('gpt-4-vision')) return 6;
            if (id.includes('dall-e-3')) return 7;
            if (id.includes('dall-e-2')) return 8;
            return 9;
          };
          return priority(a.id) - priority(b.id);
        });

      // Remover duplicados manteniendo solo el más relevante de cada tipo
      const uniqueModels = [];
      const seen = new Set();

      for (const model of filteredModels) {
        let baseType = '';
        if (model.id.includes('o1-preview')) baseType = 'o1-preview';
        else if (model.id.includes('o1-mini')) baseType = 'o1-mini';
        else if (model.id.includes('gpt-4o')) baseType = 'gpt-4o';
        else if (model.id.includes('gpt-4-turbo')) baseType = 'gpt-4-turbo';
        else if (model.id.includes('gpt-4-vision')) baseType = 'gpt-4-vision';
        else if (model.id.includes('gpt-4')) baseType = 'gpt-4';
        else if (model.id.includes('dall-e-3')) baseType = 'dall-e-3';
        else if (model.id.includes('dall-e-2')) baseType = 'dall-e-2';
        else baseType = model.id;

        if (!seen.has(baseType)) {
          seen.add(baseType);
          uniqueModels.push(model);
        }
      }

      return uniqueModels;
    } catch (error) {
      console.error('Error fetching models:', error);
      return [];
    }
  }

  static async sendMessage(
    messages: ChatMessage[],
    model: string = 'gpt-4o'
  ): Promise<string> {
    try {
      // Verificar si es un modelo que requiere max_completion_tokens
      const usesCompletionTokens = model.includes('o1');

      const requestOptions: any = {
        model: model,
        messages: messages,
        temperature: usesCompletionTokens ? 1 : 0.7, // o1 models require temperature 1
      };

      // Usar el parámetro correcto según el modelo
      if (usesCompletionTokens) {
        requestOptions.max_completion_tokens = 2000;
      } else {
        requestOptions.max_tokens = 2000;
      }

      const response = await openai.chat.completions.create(requestOptions);

      return response.choices[0]?.message?.content || 'No se recibió respuesta';
    } catch (error: any) {
      console.error('Error sending message:', error);

      if (error.status === 401) {
        throw new Error('API Key inválida');
      } else if (error.status === 429) {
        throw new Error('Límite de rate excedido');
      } else if (error.status === 500) {
        throw new Error('Error del servidor de OpenAI');
      } else {
        throw new Error(`Error: ${error.message || 'Error desconocido'}`);
      }
    }
  }

  // Función para convertir archivo a base64
  static async fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // API de Asistentes de OpenAI para análisis completo de archivos

  // Paso 1: Subir archivo a OpenAI Files API (ahora pública)
  static async uploadFile(file: File): Promise<string> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('purpose', 'assistants');

      const response = await fetch('https://api.openai.com/v1/files', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openai.apiKey}`
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error(`Error uploading file: ${response.statusText}`);
      }

      const result = await response.json();
      return result.id;
    } catch (error: any) {
      console.error('Error uploading file:', error);
      throw new Error(`Error subiendo archivo: ${error.message || 'Error desconocido'}`);
    }
  }

  // Paso 2: Crear o reutilizar asistente con Code Interpreter (ahora pública)
  static async createAssistant(fileIds: string[]): Promise<string> {
    try {
      console.log('📝 createAssistant - Creando asistente con archivos:', fileIds.length, fileIds);

      const response = await openai.beta.assistants.create({
        name: 'Analizador de Archivos',
        instructions: 'Eres un analista de datos experto. Cuando recibas archivos, analízalos completamente y proporciona insights detallados. Puedes ejecutar código Python para procesar datos, crear visualizaciones y generar reportes. Siempre explica tus hallazgos de manera clara y detallada.',
        tools: [{ type: 'code_interpreter' }],
        model: 'gpt-4-turbo',
        tool_resources: {
          code_interpreter: {
            file_ids: fileIds
          }
        }
      });

      console.log('✅ Asistente creado exitosamente con', fileIds.length, 'archivos. ID:', response.id);
      return response.id;
    } catch (error: any) {
      console.error('Error creating assistant:', error);
      throw new Error(`Error creando asistente: ${error.message || 'Error desconocido'}`);
    }
  }

  // Paso 3: Crear thread para la conversación (ahora pública)
  static async createThread(): Promise<string> {
    try {
      const response = await openai.beta.threads.create();
      console.log('Thread creado exitosamente:', response.id);
      if (!response.id) {
        throw new Error('No se recibió ID del thread');
      }
      return response.id;
    } catch (error: any) {
      console.error('Error creating thread:', error);
      throw new Error(`Error creando thread: ${error.message || 'Error desconocido'}`);
    }
  }

  // Paso 4: Agregar mensaje al thread (ahora pública)
  static async addMessageToThread(threadId: string, content: string, fileIds?: string[]): Promise<void> {
    try {
      console.log('addMessageToThread - threadId recibido:', threadId, 'tipo:', typeof threadId);

      if (!threadId || threadId === 'undefined') {
        throw new Error(`ThreadId inválido en addMessageToThread: ${threadId}`);
      }

      const messageData: any = {
        role: 'user',
        content: content
      };

      if (fileIds && fileIds.length > 0) {
        console.log('Agregando attachments para fileIds:', fileIds);
        messageData.attachments = fileIds.map(fileId => ({
          file_id: fileId,
          tools: [{ type: 'code_interpreter' }]
        }));
      }

      console.log('Creando mensaje en thread:', threadId);
      const result = await openai.beta.threads.messages.create(threadId, messageData);
      console.log('Mensaje creado exitosamente:', result.id);
    } catch (error: any) {
      console.error('Error adding message to thread:', error);
      throw new Error(`Error agregando mensaje: ${error.message || 'Error desconocido'}`);
    }
  }

  // Paso 5: Ejecutar el asistente y obtener respuesta
  static async runAssistant(threadId: string, assistantId: string): Promise<string> {
    try {
      console.log('🤖 runAssistant - INICIO');
      console.log('📋 Parámetros recibidos en runAssistant:', {
        threadId: threadId,
        threadIdType: typeof threadId,
        threadIdIsString: typeof threadId === 'string',
        threadIdLength: threadId?.length,
        threadIdStartsWith: threadId?.substring(0, 7),
        assistantId: assistantId,
        assistantIdType: typeof assistantId,
        assistantIdLength: assistantId?.length
      });

      // Validación más estricta
      if (!threadId || threadId === 'undefined' || threadId === 'null' || typeof threadId !== 'string') {
        throw new Error(`ThreadId INVALIDO en runAssistant: '${threadId}' (tipo: ${typeof threadId}, longitud: ${threadId?.length})`);
      }
      if (!assistantId || assistantId === 'undefined' || assistantId === 'null' || typeof assistantId !== 'string') {
        throw new Error(`AssistantId INVALIDO en runAssistant: '${assistantId}' (tipo: ${typeof assistantId})`);
      }

      console.log('✅ Validación exitosa en runAssistant');

      // Ejecutar el asistente
      console.log('🚀 Creando run...');
      console.log('🔍 Parámetros para crear run:', {
        threadId: threadId,
        assistantId: assistantId,
        threadIdValid: threadId && typeof threadId === 'string' && threadId.startsWith('thread_')
      });

      const run = await openai.beta.threads.runs.create(threadId, {
        assistant_id: assistantId
      });

      console.log('✅ Run creado exitosamente:', run.id);
      console.log('📋 Run details:', {
        runId: run.id,
        threadId: run.thread_id,
        assistantId: run.assistant_id,
        status: run.status
      });

      // IMPORTANTE: Verificar que el threadId sigue siendo válido
      console.log('🔍 ThreadId antes de retrieve:', {
        threadId: threadId,
        threadIdType: typeof threadId,
        threadIdLength: threadId?.length,
        runThreadId: run.thread_id
      });

      // Esperar a que complete la ejecución
      console.log('🔍 Recuperando estado del run...');
      console.log('📋 Parámetros para retrieve:', {
        threadId: threadId,
        runId: run.id,
        threadIdStillValid: threadId && typeof threadId === 'string' && threadId !== 'undefined'
      });

      // VALIDACION CRITICA antes de retrieve
      if (!threadId || threadId === 'undefined' || typeof threadId !== 'string') {
        console.error('❌ ERROR CRITICO: threadId se volvió inválido antes de retrieve!');
        console.error('🔍 Estado de variables:', {
          threadId: threadId,
          threadIdType: typeof threadId,
          runId: run.id,
          runThreadId: run.thread_id
        });
        throw new Error(`ThreadId se volvió inválido: '${threadId}' (tipo: ${typeof threadId})`);
      }

      let runStatus;
      console.log('🔧 Usando sintaxis correcta para retrieve: openai.beta.threads.runs.retrieve(runId, { thread_id })...');

      // Usar la sintaxis correcta del SDK v4: retrieve(runId, { thread_id })
      runStatus = await openai.beta.threads.runs.retrieve(run.id, {
        thread_id: threadId
      });
      console.log('✅ Estado inicial del run:', runStatus.status);

      while (runStatus.status === 'in_progress' || runStatus.status === 'queued') {
        console.log('⏳ Esperando... Estado actual:', runStatus.status);
        console.log('🔍 ThreadId en loop:', {
          threadId: threadId,
          threadIdType: typeof threadId,
          threadIdValid: threadId && threadId !== 'undefined'
        });

        await new Promise(resolve => setTimeout(resolve, 1000));

        // VALIDACION CRITICA en cada iteración del loop
        if (!threadId || threadId === 'undefined' || typeof threadId !== 'string') {
          console.error('❌ ERROR: threadId se volvió inválido en el loop!');
          throw new Error(`ThreadId inválido en loop: '${threadId}' (tipo: ${typeof threadId})`);
        }

        // Usar la sintaxis correcta del SDK v4 en el loop también
        runStatus = await openai.beta.threads.runs.retrieve(run.id, {
          thread_id: threadId
        });
        console.log('✅ Nuevo estado del run:', runStatus.status);
      }

      console.log('Run completado con estado:', runStatus.status);

      if (runStatus.status === 'failed') {
        throw new Error(`Ejecución falló: ${runStatus.last_error?.message || 'Error desconocido'}`);
      }

      // Obtener mensajes del thread
      const messages = await openai.beta.threads.messages.list(threadId);

      // Buscar la respuesta del asistente
      const assistantMessage = messages.data.find(msg =>
        msg.role === 'assistant' &&
        msg.run_id === run.id
      );

      if (!assistantMessage) {
        throw new Error('No se encontró respuesta del asistente');
      }

      // Procesar el contenido de la respuesta
      let responseContent = '';

      for (const content of assistantMessage.content) {
        if (content.type === 'text') {
          responseContent += content.text.value + '\n';
        } else if (content.type === 'image_file') {
          // Si hay imágenes generadas, agregar referencia
          responseContent += `\n![Gráfico generado](${content.image_file.file_id})\n`;
        }
      }

      return responseContent.trim();
    } catch (error: any) {
      console.error('Error running assistant:', error);
      throw new Error(`Error ejecutando análisis: ${error.message || 'Error desconocido'}`);
    }
  }

  // Función principal para analizar archivos usando Assistants API
  static async analyzeFilesWithAssistant(
    files: File[],
    userPrompt: string,
    conversationMessages: ChatMessage[] = [],
    onProgress?: (step: string, progress: number) => void
  ): Promise<string> {
    try {
      console.log('Iniciando análisis de archivos:', files.map(f => f.name));

      // Paso 1: Subir archivos
      onProgress?.('Subiendo archivos...', 10);
      const fileIds = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        console.log(`Subiendo archivo ${i + 1}/${files.length}: ${file.name}`);
        const fileId = await this.uploadFile(file);
        fileIds.push(fileId);
        onProgress?.(`Archivo ${i + 1}/${files.length} subido`, 10 + (i + 1) * (80 / files.length));
      }
      console.log('Archivos subidos exitosamente:', fileIds);
      onProgress?.('Archivos listos', 100);

      // Paso 2: Crear asistente (sin mostrar progreso)
      const assistantId = await this.createAssistant(fileIds);
      console.log('Asistente creado exitosamente:', assistantId);

      // Paso 3: Crear thread (sin mostrar progreso)
      const threadId = await this.createThread();
      console.log('Thread creado exitosamente - ID verificado:', threadId, 'tipo:', typeof threadId);

      if (!threadId || threadId === 'undefined') {
        throw new Error(`Thread ID inválido después de creación: ${threadId}`);
      }

      // Paso 4: Agregar contexto de conversación previa si existe (sin mostrar progreso)
      for (const msg of conversationMessages) {
        if (typeof msg.content === 'string') {
          console.log('Agregando mensaje de contexto, threadId:', threadId);
          await this.addMessageToThread(threadId, `${msg.role}: ${msg.content}`);
        }
      }

      // Paso 5: Agregar el mensaje actual con archivos (sin mostrar progreso)
      const fullPrompt = userPrompt +
        (files.length > 0 ? `\n\nArchivos adjuntos para analizar: ${files.map(f => f.name).join(', ')}` : '');

      console.log('Agregando mensaje principal, threadId:', threadId, 'fileIds:', fileIds);
      await this.addMessageToThread(threadId, fullPrompt, fileIds);

      // Paso 6: Ejecutar análisis (sin mostrar progreso)
      console.log('Antes de ejecutar asistente - threadId:', threadId, 'assistantId:', assistantId);

      // Verificación final antes de llamar runAssistant
      if (!threadId || threadId === 'undefined' || threadId === undefined) {
        throw new Error(`ThreadId inválido antes de runAssistant: ${threadId}`);
      }
      if (!assistantId || assistantId === 'undefined' || assistantId === undefined) {
        throw new Error(`AssistantId inválido antes de runAssistant: ${assistantId}`);
      }

      const response = await this.runAssistant(threadId, assistantId);

      console.log('Análisis completado exitosamente');
      return response;
    } catch (error: any) {
      console.error('Error in file analysis:', error);
      throw new Error(`Error analizando archivos: ${error.message || 'Error desconocido'}`);
    }
  }

  // Función nativa para enviar mensaje con archivos adjuntos (para imágenes)
  static async sendMessageWithFiles(
    conversationMessages: ChatMessage[],
    files: File[],
    userPrompt: string,
    model: string = 'gpt-4o',
    onProgress?: (step: string, progress: number) => void
  ): Promise<string> {
    try {
      // Si hay archivos que no son imágenes, usar Assistants API
      const hasNonImageFiles = files.some(file => !file.type.startsWith('image/'));

      if (hasNonImageFiles) {
        return await this.analyzeFilesWithAssistant(files, userPrompt, conversationMessages, onProgress);
      }

      // Para solo imágenes, usar la API de chat normal con vision
      let userContent: any[] = [];

      // Agregar el texto del usuario
      if (userPrompt.trim()) {
        userContent.push({
          type: 'text',
          text: userPrompt
        });
      }

      // Procesar imágenes
      for (const file of files) {
        if (file.type.startsWith('image/')) {
          const base64 = await this.fileToBase64(file);
          userContent.push({
            type: 'image_url',
            image_url: {
              url: base64,
              detail: 'high'
            }
          });
        }
      }

      const newUserMessage: ChatMessage = {
        role: 'user',
        content: userContent.length === 1 && userContent[0].type === 'text'
          ? userContent[0].text
          : userContent
      };

      const allMessages = [...conversationMessages, newUserMessage];
      const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: allMessages as any,
        max_tokens: 2000,
        temperature: 0.7
      });

      return response.choices[0]?.message?.content || 'No se recibió respuesta';
    } catch (error: any) {
      console.error('Error sending message with files:', error);
      throw new Error(`Error: ${error.message || 'Error desconocido'}`);
    }
  }

  // Función para enviar mensaje usando contexto pre-procesado
  static async sendPreProcessedMessage(
    threadId: string,
    assistantId: string,
    userPrompt: string
  ): Promise<string> {
    try {
      console.log('🚀 sendPreProcessedMessage - INICIO');
      console.log('📋 Parámetros recibidos:', {
        threadId: threadId,
        threadIdType: typeof threadId,
        threadIdLength: threadId?.length,
        assistantId: assistantId,
        assistantIdType: typeof assistantId,
        assistantIdLength: assistantId?.length,
        userPrompt: userPrompt?.substring(0, 100) + '...'
      });

      // Validar parámetros antes de proceder
      if (!threadId || threadId === 'undefined' || threadId === 'null') {
        throw new Error(`ThreadId inválido en sendPreProcessedMessage: '${threadId}' (tipo: ${typeof threadId})`);
      }
      if (!assistantId || assistantId === 'undefined' || assistantId === 'null') {
        throw new Error(`AssistantId inválido en sendPreProcessedMessage: '${assistantId}' (tipo: ${typeof assistantId})`);
      }

      console.log('✅ Validación de parámetros exitosa');

      // Agregar el mensaje del usuario al thread existente
      console.log('📝 Agregando mensaje al thread...');
      await this.addMessageToThread(threadId, userPrompt);
      console.log('✅ Mensaje agregado exitosamente');

      // Ejecutar el asistente
      console.log('🤖 Ejecutando asistente...');
      console.log('🔍 Parámetros para runAssistant:', {
        threadId: threadId,
        assistantId: assistantId,
        threadIdStillValid: threadId && threadId !== 'undefined'
      });

      const response = await this.runAssistant(threadId, assistantId);
      console.log('✅ Asistente ejecutado exitosamente');

      return response;
    } catch (error: any) {
      console.error('❌ Error sending pre-processed message:', error);
      throw new Error(`Error enviando mensaje: ${error.message || 'Error desconocido'}`);
    }
  }

  static async streamMessage(
    messages: ChatMessage[],
    model: string = 'gpt-4o',
    onChunk: (chunk: string) => void
  ): Promise<void> {
    try {
      // Verificar si es un modelo que no soporta streaming
      const supportsStreaming = !model.includes('o1');

      if (!supportsStreaming) {
        // Para modelos que no soportan streaming, usar método normal
        const response = await this.sendMessage(messages, model);
        onChunk(response);
        return;
      }

      const requestOptions: any = {
        model: model,
        messages: messages,
        temperature: 0.7,
        stream: true,
        max_tokens: 2000,
      };

      const stream = await openai.chat.completions.create(requestOptions) as any;

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || '';
        if (content) {
          onChunk(content);
        }
      }
    } catch (error: any) {
      console.error('Error streaming message:', error);
      throw new Error(`Error en streaming: ${error.message || 'Error desconocido'}`);
    }
  }

  static async generateImage(
    prompt: string,
    model: string = 'dall-e-3',
    size: '1024x1024' | '1792x1024' | '1024x1792' = '1024x1024',
    quality: 'standard' | 'hd' = 'standard'
  ): Promise<string> {
    try {
      const response = await openai.images.generate({
        model: model,
        prompt: prompt,
        n: 1,
        size: size,
        quality: quality,
      });

      return response.data?.[0]?.url || '';
    } catch (error: any) {
      console.error('Error generating image:', error);

      if (error.status === 401) {
        throw new Error('API Key inválida');
      } else if (error.status === 429) {
        throw new Error('Límite de rate excedido');
      } else if (error.status === 400) {
        throw new Error('Prompt inválido o violación de política de contenido');
      } else if (error.status === 500) {
        throw new Error('Error del servidor de OpenAI');
      } else {
        throw new Error(`Error: ${error.message || 'Error desconocido'}`);
      }
    }
  }
}

export default openai;