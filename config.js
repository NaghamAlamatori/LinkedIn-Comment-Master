// Configuration and Constants for LinkedIn Comment Master

// API Configuration
const API_CONFIG = {
  GEMINI: {
    name: 'Gemini',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent',
    model: 'gemini-1.5-flash'
  },
  OPENAI: {
    name: 'OpenAI',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-3.5-turbo'
  }
};

// Default LLM (free tier)
const DEFAULT_LLM = 'GEMINI';

// Personas for comment generation
const PERSONAS = [
  {
    id: 'insightful',
    name: 'Insightful Add-on',
    description: 'Shares a Pro Tip related to the post'
  },
  {
    id: 'congratulator',
    name: 'Sincere Congratulator',
    description: 'Warm and professional'
  },
  {
    id: 'curious',
    name: 'Curious Mind',
    description: 'Asks a specific, non-generic question'
  },
  {
    id: 'takeaway',
    name: 'Key Takeaway',
    description: 'Summarizes why the post is valuable'
  },
  {
    id: 'witty',
    name: 'The Persona',
    description: 'A witty but professional take'
  }
];

// Prompt template for LLM
const SYSTEM_PROMPT = `You are an expert at generating authentic, engaging LinkedIn comments. Your comments are professional, concise, and personalized to the specific post content. Never generate generic or template-like responses.`;

const USER_PROMPT_TEMPLATE = (postContent) => `
Please generate exactly 5 distinct LinkedIn comments for the following post content:

"${postContent}"

Generate one comment for EACH of these personas, and return ONLY valid JSON with no additional text:

[
  {"persona": "Insightful Add-on", "comment": "Share a Pro Tip related to this post in 1-2 sentences"},
  {"persona": "Sincere Congratulator", "comment": "Offer warm, professional congratulations in 1-2 sentences"},
  {"persona": "Curious Mind", "comment": "Ask a specific, non-generic question about the post content in 1 sentence"},
  {"persona": "Key Takeaway", "comment": "Summarize why this post is valuable in 1-2 sentences"},
  {"persona": "The Persona", "comment": "A witty but professional take on the post in 1-2 sentences"}
]

IMPORTANT: Return ONLY the JSON array, no markdown formatting, no code blocks, no extra text.
`;

// Storage keys
const STORAGE_KEYS = {
  API_KEY: 'lcm_api_key',
  SELECTED_LLM: 'lcm_selected_llm',
  LAST_POST: 'lcm_last_post'
};

// CSS Selector Configuration
const SELECTORS = {
  // Post container
  POST_CONTAINER: 'div.feed-shared-update-v2',

  // Post content/text
  POST_TEXT: '.feed-shared-update-v2__description-wrapper, .feed-shared-text__container, div[class*="feed-shared"] > div > span',

  // Comment input area
  COMMENT_AREA: '[role="textbox"][aria-label*="comment" i], [contenteditable="true"]',

  // Comment box wrapper
  COMMENT_BOX: '.comment-box, [class*="comment"], .feed-shared-actions'
};
