# LinkedIn Comment Master - Quick Start Guide

## Installation & Setup

### Step 1: Get an API Key (Free)
Choose one:

**Option A: Gemini (Recommended - Free)**
1. Go to https://makersuite.google.com/app/apikey
2. Click "Create API Key"
3. Generate and copy your API key

**Option B: OpenAI (Paid, $0.50-$1 per 1M tokens)**
1. Go to https://platform.openai.com/api-keys
2. Create a new API key
3. Copy your API key

### Step 2: Load Extension in Chrome
1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select the `LinkedIn Comment Master` folder
5. The extension should appear in your extensions list

### Step 3: Configure API Key
1. Click the extension icon in Chrome toolbar
2. Enter your API key
3. Select your LLM provider (Gemini or OpenAI)
4. Click "Save API Key"

### Step 4: Use the Extension
1. Go to LinkedIn.com and open your feed
2. Find a post you want to comment on
3. Look for the **✨ Generate Comments button** near the comment section
4. Click it and wait 5-10 seconds for AI suggestions
5. Copy any comment you like and paste it on LinkedIn!

## File Structure

```
manifest.json          # Extension configuration (MV3)
config.js             # Personas, API config, selectors
background.js         # Service worker - handles API calls
content.js            # Injects button into LinkedIn posts
popup.html            # UI markup
popup.js              # UI logic & state management
popup.css             # UI styling (LinkedIn-inspired)
content.css           # Button styling (easily customizable)
```

## Customization

### Change the Button Style
Edit `content.css` - the `.lcm-generate-button` class controls the button appearance:
```css
.lcm-generate-button {
  background-color: #E7F3FF;  /* Change this */
  color: #0A66C2;              /* Or this */
}
```

### Change the 5 Personas
Edit `config.js` - modify the `PERSONAS` array. Each persona includes:
- `id`: Unique identifier
- `name`: Display name
- `description`: What this persona does

### Adjust the Prompt
Edit `config.js` - modify `USER_PROMPT_TEMPLATE` function to change how the AI generates comments.

### Modify Post Selector
LinkedIn's CSS classes change frequently. If the button doesn't appear:
1. Open LinkedIn in browser
2. Right-click on a post → Inspect
3. Look for class names containing "feed", "update", or "description"
4. Update the `SELECTORS` in `config.js`

## Troubleshooting

### "Could not extract post content"
- Make sure you're on a LinkedIn post (not a page/profile)
- Try scrolling or refreshing the page
- Post may not have enough text

### "API key not valid"
- Double-check you copied the full API key
- Replicate the key from the source website
- For Gemini: check at https://makersuite.google.com/app/apikey
- For OpenAI: check at https://platform.openai.com/api-keys

### Button doesn't appear
- LinkedIn updates their CSS frequently
- Update selectors in `config.js` SELECTORS section
- Check browser console (F12) for errors
- Try refreshing the page or logging out/in

### "Failed to generate comments"
- Check your API key in settings (⚙️ button in popup)
- Gemini free tier has 60 requests/minute limit
- Try again in a few moments
- Switch to different LLM provider

### Extension doesn't load
- Make sure you're in Developer mode (`chrome://extensions`)
- Check "Details" of the extension for error messages
- Verify all files are in the correct folder

## API Costs

**Gemini (Free Tier)**
- 60 requests/minute
- $0 forever
- Great for personal/testing

**OpenAI (Pay-as-you-go)**
- gpt-3.5-turbo: ~$0.0005 per request
- No rate limit
- Good for heavy usage

## Features

✅ 5 distinct persona-based comments
✅ One-click generation
✅ Copy to clipboard
✅ Persistent API key storage
✅ Support for Gemini & OpenAI
✅ LinkedIn-native styling
✅ Fast responses (5-10 seconds)
✅ Easy to customize

## Known Limitations

- Only works on LinkedIn.com posts
- Post text must be visible (no "see more" truncation handling yet)
- Comments are English-only
- Rate limited by free tier APIs

## Tips for Better Comments

1. **Longer posts = better suggestions**: AI needs context
2. **First comment often best**: Regenerate if not satisfied
3. **Mix personas**: Use different persona suggestions for variety
4. **Edit if needed**: LLM suggestions are starting points, not final

## Privacy

- API keys stored locally in Chrome (not sent to third parties except the LLM APIs)
- Your posts are only sent to your chosen LLM provider
- No tracking, no analytics

## Support

For issues:
1. Check the troubleshooting section above
2. Review the console errors (F12 → Console)
3. Check GitHub for updates
4. Review the code - it's well-commented!

---

**Enjoy generating awesome LinkedIn comments! 🚀**
