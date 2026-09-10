import { useEffect, useState } from "react";
import "./App.css"; // Uses your existing theme styles
import Navigation from "./Navigation.jsx";
import { api } from "./api.js";

function ReferenceTuning() {
  // State for Generation Settings
  const [systemPrompt, setSystemPrompt] = useState(
    "SLT telecom, you will get a transcription of a dialog between a SLT customer and a SLT customer support operator find the complaint if not you will strait get the complaint, generate a image/ modify the reference image so it will clearly show the problem,no humans,human scale , no captions, no watermark."
  );
  const [showPreviews, setShowPreviews] = useState(true);

  // State for Add Reference Image
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadBaseName, setUploadBaseName] = useState("img6");
  const [uploadTags, setUploadTags] = useState("ZTE model, zte model, router");
  const [status, setStatus] = useState("");

  useEffect(() => {
    api.get("/tuning-settings")
      .then(({ data }) => {
        setSystemPrompt(data.systemPrompt || "");
        setShowPreviews(data.showImages !== false);
      })
      .catch(() => setStatus("Unable to load tuning settings."));
  }, []);

  const saveSettings = async () => {
    try {
      await api.put("/tuning-settings", { systemPrompt, showImages: showPreviews });
      setStatus("Settings saved.");
    } catch (error) {
      setStatus(error.response?.data?.error || "Unable to save settings.");
    }
  };

  const uploadReference = async () => {
    if (!uploadFile) {
      setStatus("Choose an image before uploading.");
      return;
    }

    const formData = new FormData();
    formData.append("file", uploadFile);
    formData.append("trigger", uploadBaseName);
    formData.append("baseName", uploadBaseName);
    formData.append("tags", JSON.stringify(uploadTags.split(",").map((tag) => tag.trim()).filter(Boolean)));

    try {
      await api.post("/upload-reference-image", formData);
      setStatus("Reference image uploaded.");
      setUploadFile(null);
    } catch (error) {
      setStatus(error.response?.data?.error || "Unable to upload reference image.");
    }
  };

  // Input styles tailored to match your theme's textarea look
  const customInputStyle = {
    width: "100%",
    padding: "12px",
    background: "rgba(255, 255, 255, 0.05)",
    border: "1px solid rgba(255, 255, 255, 0.1)",
    borderRadius: "8px",
    color: "#fff",
    fontSize: "14px",
    marginBottom: "15px",
    outline: "none",
  };

  return (
    <div className="app">
      {/* BACKGROUND DECORATIONS (Preserved from original) */}
      <div className="sky-glow sky-glow-one"></div>
      <div className="sky-glow sky-glow-two"></div>
      <div className="cloud cloud-one"></div>
      <div className="cloud cloud-two"></div>
      <div className="cloud cloud-three"></div>
      <div className="cloud cloud-four"></div>

      <div className="page-container">
        {/* HEADER (Preserved from original) */}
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

        {/* HERO SECTION / PAGE TITLE */}
        <section className="hero-section" style={{ paddingTop: "20px" }}>
          <div style={{ textAlign: "left", width: "100%", maxWidth: "800px", margin: "0 auto", paddingBottom: "10px" }}>
            <a href="/" style={{ color: "#00d2ff", textDecoration: "none", fontSize: "14px", display: "inline-flex", alignItems: "center", gap: "5px" }}>
              <span>←</span> Back to generator
            </a>
          </div>
          
          <div className="hero-title" style={{ textAlign: "left", width: "100%", maxWidth: "800px", margin: "0 auto" }}>
            <span>REFERENCE </span>
            <span className="green-text">TUNING</span>
          </div>
        </section>

        {/* GENERATION SETTINGS CARD */}
        <section className="create-card">
          <div className="create-card-header">
            <div className="create-title-area">
              <div className="create-icon">⚙</div>
              <div>
                <h2>Generation settings</h2>
              </div>
            </div>
          </div>

          <div className="form-section">
            <div className="section-title">System prompt</div>
            <div className="textarea-container">
              <textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                style={{ height: "100px" }}
              />
            </div>
          </div>

          <div className="enhancement-box" style={{ marginTop: "15px", marginBottom: "20px" }}>
            <label className="checkbox-container">
              <input
                type="checkbox"
                checked={showPreviews}
                onChange={(e) => setShowPreviews(e.target.checked)}
              />
              <span className="custom-checkbox">{showPreviews && "✓"}</span>
              <span className="checkbox-text">
                <strong>Show reference previews in the generator</strong>
              </span>
            </label>
          </div>

          <button type="button" onClick={saveSettings} className="generate-button text-button" style={{ maxWidth: "200px", padding: "10px 20px" }}>
             <span className="button-content">
                <strong>Save settings</strong>
             </span>
          </button>
        </section>

        {/* ADD REFERENCE IMAGE CARD */}
        <section className="create-card" style={{ marginTop: "30px" }}>
          <div className="create-card-header">
            <div className="create-title-area">
              <div className="create-icon">🖼</div>
              <div>
                <h2>Add reference image</h2>
              </div>
            </div>
          </div>

          <div className="form-section">
            <div className="section-title">Image</div>
            <input 
              type="file" 
              style={{...customInputStyle, color: "#999", padding: "8px"}} 
              onChange={(e) => setUploadFile(e.target.files[0])}
            />

            <div className="section-title" style={{ marginTop: "10px" }}>Base name</div>
            <input 
              type="text" 
              value={uploadBaseName}
              onChange={(e) => setUploadBaseName(e.target.value)}
              style={customInputStyle}
            />

            <div className="section-title" style={{ marginTop: "10px" }}>Tags, separated by commas</div>
            <input 
              type="text" 
              value={uploadTags}
              onChange={(e) => setUploadTags(e.target.value)}
              style={customInputStyle}
            />
          </div>

          <button type="button" onClick={uploadReference} className="generate-button text-button" style={{ maxWidth: "220px", padding: "10px 20px" }}>
             <span className="button-content">
                <strong>Upload reference</strong>
             </span>
          </button>

          {status && <div className="error-box">{status}</div>}
        </section>

        {/* FOOTER (Preserved from original) */}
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
            <strong>SLT AI Creative Studio</strong>
            <span>Intelligent Image Generation</span>
          </div>
          <div className="footer-right">
            © 2024 SLT-MOBITEL. All rights reserved.
          </div>
        </footer>

      </div>
    </div>
  );
}

export default ReferenceTuning;