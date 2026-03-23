// Content Script - Injects button into LinkedIn posts and handles UI interactions

// Store currently selected post element
let selectedPostElement = null;

// Initialize content script
document.addEventListener('DOMContentLoaded', initializeExtension);
window.addEventListener('load', initializeExtension);

// Also run immediately in case page is already loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeExtension);
} else {
  initializeExtension();
}

/**
 * Initialize the extension by adding buttons to posts
 */
function initializeExtension() {
  // Add observer to detect new posts being loaded
  observeNewPosts();

  // Process existing posts
  processExistingPosts();
}

/**
 * Use MutationObserver to detect dynamically loaded posts
 */
function observeNewPosts() {
  const observer = new MutationObserver(() => {
    processExistingPosts();
  });

  const targetNode = document.querySelector('[role="main"]') || document.body;

  observer.observe(targetNode, {
    childList: true,
    subtree: true,
    characterData: false
  });
}

/**
 * Find and process all LinkedIn posts on the page
 */
function processExistingPosts() {
  // LinkedIn uses multiple selectors for posts, try all
  const postSelectors = [
    'div[class*="feed-shared-update-v2"]',
    'article[class*="feed-shared"]',
    'div[role="article"]'
  ];

  let posts = [];
  for (const selector of postSelectors) {
    posts = posts.concat(Array.from(document.querySelectorAll(selector)));
  }

  // Remove duplicates
  posts = [...new Set(posts)];

  posts.forEach((post) => {
    // Check if button already injected
    if (post.querySelector('.lcm-generate-button')) {
      return;
    }

    // Try to find post text to validate it's a real post
    const postText = extractPostContent(post);
    if (!postText || postText.length < 10) {
      return;
    }

    // Inject button
    injectGenerateButton(post);
  });
}

/**
 * Extract text content from a post
 */
function extractPostContent(postElement) {
  // Try multiple selectors
  const selectors = [
    '.feed-shared-update-v2__description-wrapper',
    '[class*="feed-shared"] [class*="text"]',
    'div[class*="description"]',
    '[role="article"] > div > div > span'
  ];

  for (const selector of selectors) {
    const element = postElement.querySelector(selector);
    if (element) {
      const text = element.innerText || element.textContent;
      if (text && text.trim().length > 0) {
        return text.trim();
      }
    }
  }

  // Fallback: get all text from post
  const text = postElement.innerText || postElement.textContent;
  return text ? text.trim() : '';
}

/**
 * Inject the "Generate Comments" button
 */
function injectGenerateButton(postElement) {
  try {
    // Find the actions container (like, comment, share buttons area)
    let actionsContainer = postElement.querySelector(
      '[class*="feed-shared-actions"], .feed-shared-actions, [class*="social-actions"]'
    );

    // If not found, create one at the end of the post
    if (!actionsContainer) {
      // Look for comment button area
      const commentButton = postElement.querySelector('[aria-label*="comment"]');
      if (commentButton) {
        actionsContainer = commentButton.closest('[class*="actions"]');
      }
    }

    // Create button
    const button = document.createElement('button');
    button.className = 'lcm-generate-button';
    button.textContent = '✨ Generate Comments';
    button.setAttribute('aria-label', 'Generate LinkedIn comments using AI');

    // Add click event
    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      handleGenerateButtonClick(postElement);
    });

    // If we found actions container, add button there
    if (actionsContainer) {
      actionsContainer.appendChild(button);
    } else {
      // Fallback: insert before comment section
      const commentSection = postElement.querySelector('[class*="comment"]');
      if (commentSection) {
        commentSection.parentElement.insertBefore(button, commentSection);
      } else {
        // Last resort: append to post
        postElement.appendChild(button);
      }
    }
  } catch (error) {
    console.error('LCM: Error injecting button:', error);
  }
}

/**
 * Handle button click event
 */
async function handleGenerateButtonClick(postElement) {
  try {
    // Extract post content
    const postContent = extractPostContent(postElement);

    if (!postContent || postContent.length < 10) {
      showNotification('Could not extract post content', 'error');
      return;
    }

    // Store post content for popup to access
    chrome.runtime.sendMessage(
      {
        action: 'storePostContent',
        content: postContent
      },
      (response) => {
        if (chrome.runtime.lastError) {
          console.error('LCM: Error storing post:', chrome.runtime.lastError);
        }
      }
    );

    // Open popup
    // Note: We can't directly open the popup from content script,
    // so we'll tell the background script to notify the popup
    opening = true;

  } catch (error) {
    console.error('LCM: Error in button click:', error);
    showNotification('Error processing post', 'error');
  }
}

/**
 * Show temporary notification to user
 */
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `lcm-notification lcm-notification-${type}`;
  notification.textContent = message;

  document.body.appendChild(notification);

  // Auto remove after 3 seconds
  setTimeout(() => {
    notification.remove();
  }, 3000);
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getPostContent') {
    // Popup is asking for the currently stored post content
    sendResponse({ content: currentPostContent });
  }
});

// Export for use in other scripts if needed
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    extractPostContent,
    processExistingPosts,
    injectGenerateButton
  };
}
