# Telecom-Speech-to-Image-Conversion-Online

## Reference prompt flow

The app uses a reference-based image generation flow. Upload a clear device image and enter a trigger such as `router`, `fiber`, `peo tv`, `telephone`, or `internet` in the prompt field. The image is saved in `.ref-images`, matched to later requests, and sent to OpenRouter as an image-to-image reference. The generation prompt also tells the model to preserve the device's recognizable model, shape, ports, colors, and proportions.

A separate system instruction area can also be used to pass additional guidance to the image model, such as stylistic or safety constraints.

## Image generation

Images are generated server-side through OpenRouter's Image API using Google's Nano Banana model (`google/gemini-2.5-flash-image`). Add your key to `.env` before starting the server:

```env
OPENROUTER_API_KEY=your_openrouter_key
# Optional override:
# OPENROUTER_IMAGE_MODEL=google/gemini-2.5-flash-image
# Set to true, 1, yes, or on to show uploaded reference images in the UI:
# SHOW_UPLOADED_REFERENCE_IMAGE=false
```

Reference uploads must be images and are limited to 10 MB. Audio files can also be uploaded for transcription; browser microphone recording is not enabled. If no reference matches the prompt, generation continues with text only.

## Reference tuning

Open `/tuning.html` to upload and manage reference images. The tuning page supports renaming the base name, editing comma-separated tags, and changing the system prompt. Settings are saved in `.tuning-settings.json` and survive server restarts. Reference upload remains available through the API but is intentionally hidden from the generator page.