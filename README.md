# Telecom-Speech-to-Image-Conversion-Online

## Prompt enhancement

Image prompts are enriched by `prompt-enhancer.js` using the editable vocabulary in `prompt-keywords.json`. The enhancer adds Sri Lankan settings, telecom and networking terms, and visual quality guidance. It matches terms such as mobile, 4G/5G, towers, fiber, broadband, satellite, and submarine cables.

This is prompt conditioning rather than prompt injection: the user prompt remains the subject, while descriptive context is appended before it is sent to the Pollinations image model.