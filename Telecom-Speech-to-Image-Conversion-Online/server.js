const express = require('express');
const fs = require('fs');
const multer = require('multer');
const dotenv = require('dotenv');
const path = require('path');
const { buildReferencePrompt, matchReferenceRule } = require('./reference-prompt-builder');
const { ReferenceImageStore } = require('./reference-image-store');

// Load environment variables from .env file
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const clientOrigin = process.env.CLIENT_ORIGIN || '*';
const showUploadedReferenceImage = /^(1|true|yes|on)$/i.test(process.env.SHOW_UPLOADED_REFERENCE_IMAGE || '');
const tuningSettingsPath = path.join(__dirname, '.tuning-settings.json');
const defaultSystemPrompt = 'You are creating a realistic telecom support image. Keep the scene clear, human-scale, no captions, no text, no logos, no watermark.';
const openRouterApiKey = String(
    process.env.OPENROUTER_API_KEY || process.env['OPEN-ROUTER-API'] || ''
).trim();
const openRouterImageModel = process.env.OPENROUTER_IMAGE_MODEL || 'google/gemini-2.5-flash-image';
const groqApiKey = process.env.GROQ_API_KEY || process.env.GROQ_API || process.env['GROQ-API'] || process.env.OPENAI_API_KEY || process.env.OPENAI_KEY;
const groqApiKeyName = process.env.GROQ_API_KEY ? 'GROQ_API_KEY' : process.env.GROQ_API ? 'GROQ_API' : process.env['GROQ-API'] ? 'GROQ-API' : process.env.OPENAI_API_KEY ? 'OPENAI_API_KEY' : process.env.OPENAI_KEY ? 'OPENAI_KEY' : null;

// Set up memory storage for handling file uploads from the frontend
const upload = multer({ storage: multer.memoryStorage() });
const referenceUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        callback(null, file.mimetype.startsWith('image/'));
    }
});
const referenceUploadDir = path.join(__dirname, '.ref-images');
const referenceImageStore = new ReferenceImageStore(referenceUploadDir);

function readTuningSettings() {
    try {
        const saved = JSON.parse(fs.readFileSync(tuningSettingsPath, 'utf8'));
        return {
            systemPrompt: typeof saved.systemPrompt === 'string' ? saved.systemPrompt : defaultSystemPrompt,
            showImages: typeof saved.showImages === 'boolean' ? saved.showImages : showUploadedReferenceImage
        };
    } catch (error) {
        return { systemPrompt: defaultSystemPrompt, showImages: showUploadedReferenceImage };
    }
}

function writeTuningSettings(settings) {
    const cleanSettings = {
        systemPrompt: String(settings.systemPrompt || '').trim() || defaultSystemPrompt,
        showImages: Boolean(settings.showImages)
    };
    fs.writeFileSync(tuningSettingsPath, JSON.stringify(cleanSettings, null, 2));
    return cleanSettings;
}

function getImageMimeType(fileName) {
    const extension = path.extname(fileName || '').toLowerCase();
    return {
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.webp': 'image/webp',
        '.gif': 'image/gif'
    }[extension] || 'image/png';
}

// Serve static files (like index.html) from the "public" folder
app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', clientOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
});
app.use(express.static(path.join(__dirname, 'public')));
app.use('/.ref-images', express.static(referenceUploadDir));
app.use('/reference-images', express.static(referenceUploadDir));
app.use(express.json({ limit: '10mb' }));

app.get('/api/reference-images', (req, res) => {
    const settings = readTuningSettings();
    res.json({
        entries: referenceImageStore.list(),
        showImages: settings.showImages
    });
});

app.get('/api/tuning-settings', (req, res) => {
    res.json(readTuningSettings());
});

app.put('/api/tuning-settings', (req, res) => {
    try {
        res.json(writeTuningSettings({
            ...readTuningSettings(),
            systemPrompt: req.body?.systemPrompt,
            showImages: req.body?.showImages
        }));
    } catch (error) {
        res.status(400).json({ error: error.message || 'Unable to save tuning settings.' });
    }
});

app.post('/api/upload-reference-image', referenceUpload.single('file'), (req, res) => {
    const trigger = String(req.body?.trigger || '').trim();
    const file = req.file;

    if (!trigger || !file) {
        return res.status(400).json({ error: 'Both a trigger word and an image file are required.' });
    }

    try {
        let tags = req.body?.tags;
        if (typeof tags === 'string') {
            try { tags = JSON.parse(tags); } catch (error) { /* Keep comma-separated tags. */ }
        }
        const stored = referenceImageStore.add(
            trigger,
            file,
            req.body?.baseName || req.body?.label || trigger,
            tags
        );
        res.json({ success: true, reference: stored });
    } catch (error) {
        res.status(400).json({ error: error.message || 'Unable to store the reference image.' });
    }
});

app.put('/api/reference-images', (req, res) => {
    try {
        const updated = referenceImageStore.update(req.body?.fileName, req.body?.baseName, req.body?.tags);
        res.json({ success: true, reference: updated });
    } catch (error) {
        res.status(400).json({ error: error.message || 'Unable to update the reference image.' });
    }
});

app.post('/api/enhance-prompt', (req, res) => {
    const prompt = req.body?.prompt;
    const systemPrompt = readTuningSettings().systemPrompt;

    if (typeof prompt !== 'string' || !prompt.trim()) {
        return res.status(400).json({ error: "A non-empty prompt is required." });
    }

    const referenceMatch = referenceImageStore.pickBestMatch(prompt);

    const matchedReference = referenceMatch || {
        label: matchReferenceRule(prompt),
        path: null,
        trigger: 'default'
    };

    const finalPrompt = buildReferencePrompt(prompt, systemPrompt, matchedReference.label);
    res.json({
        prompt: finalPrompt,
        reference: matchedReference,
        trigger: matchedReference.trigger || 'default'
    });
});

app.post('/api/generate-image', async (req, res) => {
    const prompt = req.body?.prompt;

    if (typeof prompt !== 'string' || !prompt.trim()) {
        return res.status(400).json({ error: "A non-empty prompt is required." });
    }

    if (!openRouterApiKey) {
        return res.status(500).json({ error: "Missing OpenRouter API key. Set OPEN-ROUTER-API in your .env file." });
    }

    try {
        const reference = req.body?.referenceFileName
            ? referenceImageStore.getByFileName(req.body.referenceFileName)
            : referenceImageStore.pickBestMatch(prompt);
        const referenceDataUrl = reference
            ? `data:${getImageMimeType(reference.fileName)};base64,${fs.readFileSync(path.join(referenceUploadDir, reference.fileName)).toString('base64')}`
            : null;
        const inputReferences = reference
            ? [{
                type: 'image_url',
                image_url: {
                    url: referenceDataUrl
                }
            }]
            : undefined;
        const generationPrompt = reference
            ? `Use the attached reference image as the exact visual reference for the telecom device. Preserve its recognizable model, shape, ports, colors, and proportions. ${prompt.trim()}`
            : prompt.trim();

        const response = await fetch('https://openrouter.ai/api/v1/images', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${openRouterApiKey}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': `http://localhost:${PORT}`,
                'X-Title': 'Telecom Speech to Image Generator'
            },
            body: JSON.stringify({
                model: openRouterImageModel,
                prompt: generationPrompt,
                n: 1,
                size: '1024x1024',
                ...(inputReferences ? { input_references: inputReferences } : {})
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('OpenRouter API error', { status: response.status, body: errorText });
            let providerMessage = '';
            try {
                providerMessage = JSON.parse(errorText)?.error?.message || '';
            } catch (parseError) {
                providerMessage = '';
            }
            if (response.status === 401) {
                return res.status(401).json({
                    error: 'OpenRouter rejected the API key. Replace OPENROUTER_API_KEY or OPEN-ROUTER-API in the backend .env file and restart the server.'
                });
            }
            return res.status(response.status).json({ error: providerMessage || 'OpenRouter image generation failed.' });
        }

        const data = await response.json();
        const image = data?.data?.[0] || data?.images?.[0] || data?.result?.[0] || data?.output?.[0] || data;
        const b64Json = image?.b64_json || image?.base64 || image?.image_base64 || image?.image?.b64_json || image?.image?.base64;
        const mediaType = image?.media_type || image?.mime_type || image?.image?.media_type || 'image/png';
        const imageUrl = image?.url || image?.image_url || image?.image?.url || image?.image?.image_url ||
            (b64Json ? `data:${mediaType};base64,${b64Json}` : null);

        if (!imageUrl) {
            console.error('OpenRouter returned unexpected payload', JSON.stringify(data).slice(0, 4000));
            return res.status(502).json({ error: 'OpenRouter returned no generated image.' });
        }

        res.json({ imageUrl, model: openRouterImageModel, reference });
    } catch (error) {
        console.error('Image generation error:', error);
        res.status(503).json({ error: 'Unable to reach OpenRouter image generation service.' });
    }
});

// Secure Proxy Endpoint: Frontend sends audio here; server talks to Groq
app.post('/api/transcribe', upload.single('file'), async (req, res) => {
    try {
        console.log('Received /api/transcribe request', {
            file: req.file ? { originalname: req.file.originalname, mimetype: req.file.mimetype, size: req.file.size } : null,
            prompt: req.body.prompt
        });

        if (!req.file) {
            console.error('No file found in request body');
            return res.status(400).json({ error: "No audio file uploaded." });
        }

        if (!groqApiKey) {
            console.error('Missing API key', {
                GROQ_API_KEY: process.env.GROQ_API_KEY,
                GROQ_API: process.env.GROQ_API,
                GROQ_API_DASH: process.env['GROQ-API'],
                OPENAI_API_KEY: process.env.OPENAI_API_KEY,
                OPENAI_KEY: process.env.OPENAI_KEY
            });
            return res.status(500).json({ error: "Missing Groq API key. Set GROQ_API_KEY, GROQ_API, GROQ-API, OPENAI_API_KEY, or OPENAI_KEY in your environment." });
        }

        const prompt = req.body.prompt?.trim();

        // 1. Reconstruct the audio file as a Blob using the uploaded buffer
        const audioBlob = new Blob([req.file.buffer], { type: req.file.mimetype || 'audio/wav' });
        
        // 2. Prepare the FormData for Groq
        const formData = new FormData();
        formData.append("file", audioBlob, req.file.originalname || "recording.wav");
        formData.append("model", "whisper-large-v3-turbo");
        formData.append("language", "en");

        // 3. Send request to Groq using the secure server-side API Key
        const groqResponse = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${groqApiKey}`
            },
            body: formData
        });

        if (!groqResponse.ok) {
            const errorText = await groqResponse.text();
            console.error('Groq API error', { status: groqResponse.status, body: errorText, keySource: groqApiKeyName });
            const isInvalidKey = errorText.includes('invalid_api_key') || errorText.includes('Invalid API Key');
            if (isInvalidKey) {
                return res.status(401).json({ error: "Invalid Groq API key. Check the value in your .env file and restart the server." });
            }
            throw new Error(`Groq API responded with error: ${errorText}`);
        }

        const data = await groqResponse.json();
        
        // 4. Send the transcription text and prompt back to the frontend
        const transcribedText = data.text || '';
        const referenceMatch = referenceImageStore.pickBestMatch(prompt || transcribedText);
        const matchedReference = referenceMatch || {
            label: matchReferenceRule(prompt || transcribedText),
            path: null,
            trigger: 'default'
        };
        const imagePrompt = req.body.enhance === 'false'
            ? (prompt || transcribedText)
            : buildReferencePrompt(prompt || transcribedText, readTuningSettings().systemPrompt, matchedReference.label);
        res.json({ text: transcribedText, prompt: imagePrompt, reference: matchedReference });

    } catch (error) {
        console.error("Transcription error:", error);
        const userMsg = error instanceof Error ? error.message : String(error);
        const isNetworkFailure = userMsg.includes('fetch failed') || userMsg.includes('ConnectTimeoutError') || userMsg.includes('UND_ERR_CONNECT_TIMEOUT');
        if (isNetworkFailure) {
            return res.status(503).json({ error: "Unable to reach Groq transcription service. Check network access, firewall/proxy, or Groq service availability." });
        }
        res.status(500).json({ error: userMsg });
    }
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});

app.put('/api/reference-images', (req, res) => {
    try {
        const updated = referenceImageStore.update(req.body?.fileName, req.body?.baseName, req.body?.tags);
        res.json({ success: true, reference: updated });
    } catch (error) {
        res.status(400).json({ error: error.message || 'Unable to update the reference image.' });
    }
});