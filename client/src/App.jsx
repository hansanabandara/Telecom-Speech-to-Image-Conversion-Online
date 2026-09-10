import { useState, useRef } from "react";
import "./App.css";
import Navigation from "./Navigation.jsx";
import { api } from "./api.js";

function App() {
  const [prompt, setPrompt] = useState("");
  const [audioFile, setAudioFile] = useState(null);
  const [skipEnhancement, setSkipEnhancement] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef(null);

  // =========================
  // AUDIO HANDLERS
  // =========================

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];

    if (file) {
      setAudioFile(file);
      setError("");
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];

    if (file) {
      setAudioFile(file);
      setError("");
    }
  };

  // =========================
  // SUBMIT
  // =========================

  const handleSubmit = async (actionType) => {
    setLoading(true);
    setError("");
    setResult(null);

    try {
      let originalPrompt = prompt.trim();
      let enhancedPrompt = originalPrompt;

      if (actionType === "audio") {
        if (!audioFile) {
          setError("Please upload an audio file.");
          return;
        }

        const transcriptionData = new FormData();
        transcriptionData.append("file", audioFile);
        transcriptionData.append("enhance", String(!skipEnhancement));
        if (prompt.trim()) transcriptionData.append("prompt", prompt.trim());

        const transcription = await api.post("/transcribe", transcriptionData);
        originalPrompt = transcription.data.text || prompt.trim();
        enhancedPrompt = transcription.data.prompt || originalPrompt;
      } else if (!originalPrompt) {
        setError("Please enter a prompt or upload an audio file.");
        return;
      }

      const generation = await api.post("/generate-image", {
        prompt: enhancedPrompt,
      });

      setResult({
        originalPrompt,
        enhancedPrompt: enhancedPrompt !== originalPrompt ? enhancedPrompt : "",
        image: generation.data.imageUrl
          ? { url: generation.data.imageUrl }
          : null,
        reference: generation.data.reference,
      });
    } catch (err) {
      console.error(err);

      const serverMessage = err.response?.data?.error || err.response?.data?.message;
      setError(
        serverMessage ||
          (err.response?.status === 401
            ? "The AI provider rejected the configured API key. Check the backend .env file."
            : "Oops! Something went wrong while generating.")
      );
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // IMAGE SOURCE
  // =========================

  const getImageSource = () => {
    if (!result?.image) return null;

    if (result.image.data) {
      return `data:${result.image.mimeType};base64,${result.image.data}`;
    }

    if (result.image.url) return result.image.url;

    return null;
  };

  const imageSource = getImageSource();

  return (
    <div className="app">

      {/* ==========================================
          BACKGROUND DECORATIONS
      ========================================== */}

      <div className="sky-glow sky-glow-one"></div>
      <div className="sky-glow sky-glow-two"></div>

      <div className="cloud cloud-one"></div>
      <div className="cloud cloud-two"></div>
      <div className="cloud cloud-three"></div>
      <div className="cloud cloud-four"></div>

      {/* ==========================================
          MAIN CONTAINER
      ========================================== */}

      <div className="page-container">

        {/* ==========================================
            HEADER
        ========================================== */}

        <header className="top-header">

          <div className="logo-container" aria-label="SLT-MOBITEL logo">
            <div className="brand-logo" role="img" aria-label="SLT-MOBITEL">
              <div className="brand-mark" aria-hidden="true">
                <span className="brand-bar bar-one"></span>
                <span className="brand-bar bar-two"></span>
                <span className="brand-dot"></span>
              </div>

              <div className="brand-wordmark" aria-hidden="true">
                <div className="brand-name">
                  <span className="brand-slt">SLT</span>
                  <span className="brand-mobitel">MOBITEL</span>
                </div>
                <div className="brand-tagline">The Connection</div>
              </div>
            </div>
          </div>

          <div className="powered-badge">
            <span className="powered-dot"></span>
            <span>AI Powered</span>
          </div>

          <Navigation />

        </header>

        {/* ==========================================
            HERO SECTION
        ========================================== */}

        <section className="hero-section">

          <div className="hero-title">
            <span>AI CREATIVE </span>
            <span className="green-text">STUDIO</span>
          </div>

          <div className="hero-subtitle-row">

            <div className="hero-line"></div>

            <div className="hero-subtitle">
              Voice &amp; Text to Image
            </div>

            <div className="hero-line"></div>

          </div>

          <p className="hero-description">
            Transform your ideas into stunning visuals instantly.
          </p>

        </section>

        {/* ==========================================
            CREATE CARD
        ========================================== */}

        <section className="create-card">

          {/* CARD HEADER */}

          <div className="create-card-header">

            <div className="create-title-area">

              <div className="create-icon">
                ✧
              </div>

              <div>
                <h2>Create an Image</h2>

                <p>
                  Choose a method and describe what you want to create.
                </p>
              </div>

            </div>

            <div className="ai-chip-icon">
              <span>AI</span>
            </div>

          </div>

          {/* ==========================================
              TEXT PROMPT
          ========================================== */}

          <div className="form-section">

            <div className="section-heading">

              <div className="section-title">
                <span className="blue-icon">✎</span>
                Text Prompt
              </div>

              <span className="optional-badge">
                OPTIONAL
              </span>

            </div>

            <div className="textarea-container">

              <textarea
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  setError("");
                }}
                placeholder="Describe your imagination here..."
              />

              <span className="character-count">
                {prompt.length} characters
              </span>

            </div>

          </div>

          {/* ==========================================
              OR DIVIDER
          ========================================== */}

          <div className="or-divider">

            <div className="or-line"></div>

            <div className="or-circle">
              OR
            </div>

            <div className="or-line"></div>

          </div>

          {/* ==========================================
              VOICE INPUT
          ========================================== */}

          <div className="form-section">

            <div className="section-heading">

              <div className="section-title">
                <span className="blue-icon microphone">
                  🎙
                </span>

                Voice Input
              </div>

              <span className="optional-badge">
                OPTIONAL
              </span>

            </div>

            <div
              className={`upload-area ${
                isDragging ? "dragging" : ""
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >

              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                onChange={handleFileChange}
                hidden
              />

              <div className="upload-icon">
                {audioFile ? "✓" : "☁"}
              </div>

              <div className="upload-text">

                <strong>
                  {audioFile
                    ? audioFile.name
                    : "Drop your audio file here"}
                </strong>

                <span>
                  {audioFile
                    ? "Audio file selected successfully"
                    : "or click to browse from your computer"}
                </span>

                {!audioFile && (
                  <small>
                    Supports: MP3, WAV, M4A, OGG, WEBM
                  </small>
                )}

              </div>

              <button
                type="button"
                className="browse-button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                Browse Files
              </button>

            </div>

          </div>

          {/* ==========================================
              ENHANCEMENT CHECKBOX
          ========================================== */}

          <div className="enhancement-box">

            <label className="checkbox-container">

              <input
                type="checkbox"
                checked={skipEnhancement}
                onChange={(e) =>
                  setSkipEnhancement(e.target.checked)
                }
              />

              <span className="custom-checkbox">
                {skipEnhancement && "✓"}
              </span>

              <span className="checkbox-text">

                <strong>
                  Skip Keyword Enhancement
                </strong>

                <small>
                  Generate directly from the original prompt
                </small>

              </span>

            </label>

          </div>

          {/* ==========================================
              ACTION BUTTONS
          ========================================== */}

          <div className="action-buttons">

            {/* VOICE BUTTON */}

            <button
              type="button"
              className={`generate-button voice-button ${
                !audioFile || loading
                  ? "button-disabled"
                  : ""
              }`}
              onClick={() => handleSubmit("audio")}
              disabled={loading || !audioFile}
            >

              <span className="button-icon">
                🎙
              </span>

              <span className="button-content">

                <strong>
                  {loading
                    ? "Processing..."
                    : "Generate from Voice"}
                </strong>

                <small>
                  Upload audio file
                </small>

              </span>

              <span className="button-arrow">
                →
              </span>

            </button>

            {/* TEXT BUTTON */}

            <button
              type="button"
              className={`generate-button text-button ${
                !prompt.trim() || loading
                  ? "button-disabled"
                  : ""
              }`}
              onClick={() => handleSubmit("prompt")}
              disabled={loading || !prompt.trim()}
            >

              <span className="button-icon">
                ✦
              </span>

              <span className="button-content">

                <strong>
                  {loading
                    ? "Generating..."
                    : "Generate from Text"}
                </strong>

                <small>
                  Use your prompt
                </small>

              </span>

              <span className="button-arrow">
                →
              </span>

            </button>

          </div>

          {/* ==========================================
              ERROR
          ========================================== */}

          {error && (

            <div className="error-box">

              <div className="error-icon">
                !
              </div>

              <div className="error-message">
                {error}
              </div>

            </div>

          )}

        </section>

        {/* ==========================================
            RESULT SECTION
        ========================================== */}

        {result && (

          <section className="result-card">

            {/* RESULT HEADER */}

            <div className="result-header">

              <div className="success-title">

                <div className="success-icon">
                  ✓
                </div>

                <strong>
                  Successfully Generated
                </strong>

              </div>

              <div className="result-time">
                <span>▣</span>
                Just now
              </div>

            </div>

            {/* RESULT BODY */}

            <div className="result-body">

              {/* LEFT */}

              <div className="result-information">

                {/* ORIGINAL PROMPT */}

                <div className="result-info-block">

                  <div className="result-info-title blue">
                    <span>▧</span>
                    Original Prompt
                  </div>

                  <p>
                    "
                    {result.originalPrompt || prompt}
                    "
                  </p>

                </div>

                {/* ENHANCED PROMPT */}

                {result.enhancedPrompt && (

                  <div className="result-info-block">

                    <div className="result-info-title green">
                      <span>✦</span>
                      Enhanced Prompt
                    </div>

                    <p>
                      {result.enhancedPrompt}
                    </p>

                  </div>

                )}

              </div>

              {/* RIGHT */}

              <div className="result-image-area">

                {imageSource ? (

                  <>
                    <div className="generated-image-wrapper">

                      <img
                        src={imageSource}
                        alt="Generated AI Result"
                        className="generated-image"
                      />

                    </div>

                    <div className="image-actions">

                      {result.image?.url && (

                        <a
                          href={result.image.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="image-action open-action"
                        >
                          Open Image
                          <span>↗</span>
                        </a>

                      )}

                      <a
                        href={
                          result.image?.url ||
                          imageSource
                        }
                        download="generated-image.jpg"
                        className="image-action download-action"
                      >
                        Download Image
                        <span>↓</span>
                      </a>

                    </div>
                  </>

                ) : (

                  <div className="no-image">
                    Image not found in the response payload.
                  </div>

                )}

              </div>

            </div>

          </section>

        )}

        {/* ==========================================
            FOOTER
        ========================================== */}

        <footer className="footer">

          <div className="footer-logo" aria-label="SLT-MOBITEL logo">
            <div className="brand-logo footer-brand" role="img" aria-label="SLT-MOBITEL">
              <div className="brand-mark" aria-hidden="true">
                <span className="brand-bar bar-one"></span>
                <span className="brand-bar bar-two"></span>
                <span className="brand-dot"></span>
              </div>

              <div className="brand-wordmark" aria-hidden="true">
                <div className="brand-name">
                  <span className="brand-slt">SLT</span>
                  <span className="brand-mobitel">MOBITEL</span>
                </div>
              </div>
            </div>
          </div>

          <div className="footer-center">

            <strong>
              SLT AI Creative Studio
            </strong>

            <span>
              Intelligent Image Generation
            </span>

          </div>

          <div className="footer-right">
            © 2024 SLT-MOBITEL. All rights reserved.
          </div>

        </footer>

      </div>
    </div>
  );
}

export default App;