export interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  attachments?: File[];
  imageUrl?: string;
  type?: 'text' | 'image';
  attachedImages?: string[]; // URLs de las imágenes adjuntas para mostrar en la UI
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  model: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface GPTModel {
  id: string;
  name: string;
  description: string;
  capabilities: string[];
  isCustom: boolean;
}

export interface CustomGPT {
  id: string;
  name: string;
  description: string;
  instructions: string;
  model: string;
  capabilities: string[];
  icon?: string;
  createdAt: Date;
}