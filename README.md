# Telecom-Speech-to-Image-Conversion-Online

## Prompt enhancement

Image prompts are enriched by `prompt-enhancer.js` using the editable vocabulary in `prompt-keywords.json`. The enhancer adds Sri Lankan settings, telecom and networking terms, and visual quality guidance. It matches terms such as mobile, 4G/5G, towers, fiber, broadband, satellite, and submarine cables.

This is prompt conditioning rather than prompt injection: the user prompt remains the subject, while descriptive context is appended before it is sent to the image model.

## Image generation

Images are generated server-side through OpenRouter using Google's Nano Banana model (`google/gemini-2.5-flash-image`). Add your key to `.env` before starting the server:

```env
OPEN-ROUTER-API=your_openrouter_key
# Optional override:
# OPENROUTER_IMAGE_MODEL=google/gemini-2.5-flash-image
```

Audio files can be uploaded for transcription. Browser microphone recording is not enabled. Use **Skip Keyword Enhancement** to send the original prompt directly to Nano Banana.