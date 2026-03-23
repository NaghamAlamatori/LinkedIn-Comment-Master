// Background Service Worker - Handles API calls to avoid CORS issues

let currentPostContent = null;

// Listen for messages from content script and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'generateComments') {
    handleGenerateComments(request, sendResponse);
    return true; // Keep the message channel open for async response
  }

  if (request.action === 'getPostContent') {
    sendResponse({ content: currentPostContent });
  }

  if (request.action === 'storePostContent') {
    currentPostContent = request.content;
    sendResponse({ success: true });
  }
});

/**
 * Main handler for generating comments
 */
async function handleGenerateComments(request, sendResponse) {
  try {
    const { postContent, apiKey, llmType } = request;

    if (!apiKey) {
      sendResponse({ error: 'API key not configured. Please set it in the popup.' });
      return;
    }

    if (!postContent) {
      sendResponse({ error: 'No post content found. Please navigate to a LinkedIn post.' });
      return;
    }

    let comments;

    if (llmType === 'GEMINI') {
      comments = await generateWithGemini(postContent, apiKey);
    } else if (llmType === 'OPENAI') {
      comments = await generateWithOpenAI(postContent, apiKey);
    } else {
      sendResponse({ error: 'Invalid LLM type selected.' });
      return;
    }

    sendResponse({ success: true, comments });
  } catch (error) {
    sendResponse({ error: error.message || 'Failed to generate comments' });
  }
}

/**
 * Generate comments using Gemini API
 */
async function generateWithGemini(postContent, apiKey) {
  const endpoint = `${API_CONFIG.GEMINI.endpoint}?key=${apiKey}`;

  const requestBody = {
    contents: [
      {
        parts: [
          { text: SYSTEM_PROMPT },
          { text: USER_PROMPT_TEMPLATE(postContent) }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.7,
      topK: 40,
      topP: 0.95,
      max_output_tokens: 2048
    }
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      errorData.error?.message || `Gemini API error: ${response.status}`
    );
  }

  const data = await response.json();
  const responseText = data.candidates[0]?.content?.parts[0]?.text;

  if (!responseText) {
    throw new Error('Invalid response from Gemini API');
  }

  // Parse JSON from response
  const comments = parseCommentsFromResponse(responseText);
  return comments;
}

/**
 * Generate comments using OpenAI API
 */
async function generateWithOpenAI(postContent, apiKey) {
  const endpoint = API_CONFIG.OPENAI.endpoint;

  const requestBody = {
    model: API_CONFIG.OPENAI.model,
    messages: [
      {
        role: 'system',
        content: SYSTEM_PROMPT
      },
      {
        role: 'user',
        content: USER_PROMPT_TEMPLATE(postContent)
      }
    ],
    temperature: 0.7,
    max_tokens: 1000
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      errorData.error?.message || `OpenAI API error: ${response.status}`
    );
  }

  const data = await response.json();
  const responseText = data.choices[0]?.message?.content;

  if (!responseText) {
    throw new Error('Invalid response from OpenAI API');
  }

  // Parse JSON from response
  const comments = parseCommentsFromResponse(responseText);
  return comments;
}

/**
 * Parse JSON comments from API response
 */
function parseCommentsFromResponse(responseText) {
  try {
    // Extract JSON from response (may be wrapped in markdown code blocks)
    let jsonString = responseText.trim();

    // Remove markdown code blocks if present
    if (jsonString.includes('```json')) {
      jsonString = jsonString.split('```json')[1].split('```')[0].trim();
    } else if (jsonString.includes('```')) {
      jsonString = jsonString.split('```')[1].split('```')[0].trim();
    }

    const parsed = JSON.parse(jsonString);

    // Validate structure
    if (!Array.isArray(parsed) || parsed.length !== 5) {
      throw new Error('Response does not contain exactly 5 comments');
    }

    // Validate each comment has required fields
    return parsed.map((item, index) => ({
      persona: item.persona || PERSONAS[index].name,
      comment: item.comment || '',
      id: PERSONAS[index].id
    }));
  } catch (error) {
    throw new Error(`Failed to parse API response: ${error.message}`);
  }
}
