export const PROVIDERS = [
  { id:"openai", name:"OpenAI", baseUrl:"https://api.openai.com/v1", defaultModel:"gpt-4.1-mini", keyLabel:"OpenAI API key" },
  { id:"anthropic", name:"Anthropic / Claude", baseUrl:"https://api.anthropic.com/v1", defaultModel:"claude-3-5-haiku-latest", keyLabel:"Anthropic API key" },
  { id:"gemini", name:"Google Gemini", baseUrl:"https://generativelanguage.googleapis.com/v1beta", defaultModel:"gemini-2.5-flash", keyLabel:"Google AI API key" },
  { id:"mistral", name:"Mistral", baseUrl:"https://api.mistral.ai/v1", defaultModel:"mistral-small-latest", keyLabel:"Mistral API key" },
  { id:"openrouter", name:"OpenRouter", baseUrl:"https://openrouter.ai/api/v1", defaultModel:"openai/gpt-4.1-mini", keyLabel:"OpenRouter API key" },
  { id:"deepseek", name:"DeepSeek", baseUrl:"https://api.deepseek.com/v1", defaultModel:"deepseek-chat", keyLabel:"DeepSeek API key" },
  { id:"groq", name:"Groq", baseUrl:"https://api.groq.com/openai/v1", defaultModel:"llama-3.3-70b-versatile", keyLabel:"Groq API key" },
  { id:"xai", name:"xAI", baseUrl:"https://api.x.ai/v1", defaultModel:"grok-3-mini", keyLabel:"xAI API key" },
  { id:"together", name:"Together AI", baseUrl:"https://api.together.xyz/v1", defaultModel:"meta-llama/Llama-3.3-70B-Instruct-Turbo", keyLabel:"Together API key" },
  { id:"fireworks", name:"Fireworks AI", baseUrl:"https://api.fireworks.ai/inference/v1", defaultModel:"accounts/fireworks/models/llama-v3p3-70b-instruct", keyLabel:"Fireworks API key" },
  { id:"cerebras", name:"Cerebras", baseUrl:"https://api.cerebras.ai/v1", defaultModel:"llama-3.3-70b", keyLabel:"Cerebras API key" },
  { id:"ollama", name:"Ollama (local)", baseUrl:"http://localhost:11434/v1", defaultModel:"llama3.2", keyLabel:"API key (if required)" },
  { id:"custom", name:"Custom OpenAI-compatible", baseUrl:"", defaultModel:"", keyLabel:"Provider API key" },
] as const;
export type ProviderId = typeof PROVIDERS[number]["id"];
export function getProvider(id: string) { return PROVIDERS.find((provider) => provider.id === id); }
export function defaultModelFor(id: string) { return getProvider(id)?.defaultModel ?? ""; }
