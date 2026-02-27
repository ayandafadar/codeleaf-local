# 🌿 EcoSync CodeSense

**AMD-Accelerated Local Semantic Code Search**

> "Your code never leaves your laptop. No cloud costs, no privacy leaks, and 80% less energy than using a cloud LLM for search."

Built for the **AMD Slingshot Hackathon 2026** — demonstrating "Intelligence per Watt" with local AI inference on AMD hardware.

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- AMD GPU with DirectML support (optional — falls back to CPU)

### 1. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. (Optional) Download the ONNX Model

For real AMD-accelerated embeddings, download the quantized MiniLM model:

```bash
mkdir -p backend/models/minilm
# Download all-MiniLM-L6-v2 ONNX model files into backend/models/minilm/
# Required files: model.onnx, vocab.txt
```

The app works without the model — it uses deterministic mock embeddings that still demonstrate the full search pipeline.

### 3. Start the Backend

```bash
cd backend
npm run dev
# Server starts on http://localhost:3001
```

### 4. Start the Frontend

```bash
cd frontend
npm run dev
# UI available at http://localhost:5173
```

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────┐
│                    React Frontend                    │
│  Command Palette Search · Syntax Highlighting · UI  │
└──────────────────────┬──────────────────────────────┘
                       │ HTTP (localhost)
┌──────────────────────▼──────────────────────────────┐
│                 Express Backend                      │
│                                                      │
│  ┌──────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │ Scanner  │→ │  Embedding   │→ │   LanceDB     │  │
│  │(TreeSit) │  │ (DirectML)   │  │ (Vector Store)│  │
│  └──────────┘  └──────────────┘  └───────────────┘  │
│                                                      │
│  ┌─────────────────────────────────────────────────┐ │
│  │       Carbon Savings Calculator                 │ │
│  │   15W AMD Local vs 300W Cloud GPU Cluster       │ │
│  └─────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────┘
```

## 🔑 Key Features

| Feature | Description |
|---------|-------------|
| **Repository Scanner** | Tree-sitter powered function/class extraction |
| **AMD DirectML** | Hardware-accelerated embeddings via onnxruntime-node |
| **LanceDB** | Local vector database — no cloud required |
| **Carbon Calculator** | Real-time energy savings vs cloud GPU |
| **100% Offline** | Zero data transmission, complete privacy |
| **Spotlight Search** | Command palette UI (⌘K) with syntax highlighting |

## 📊 For Judges

**"Intelligence per Watt"** — CodeSense runs the complete ML inference pipeline locally on AMD hardware:

- **15W TDP** (AMD Ryzen mobile) vs **300W+** (Cloud GPU cluster)
- **96%+ energy savings** per query
- **Zero network latency** — inference happens on-device
- **Complete privacy** — code never leaves the developer's machine
- **No API costs** — no per-token billing, no rate limits

---

## 📁 Project Structure

```
backend/
  src/
    services/
      scanner.ts       # Tree-sitter code chunking
      embedding.ts      # ONNX + DirectML embeddings
      vectorStore.ts    # LanceDB vector search
      carbon.ts         # Energy savings calculator
    routes/
      api.ts            # Express REST API
    index.ts            # Server entry point

frontend/
  src/
    components/
      Navbar.tsx         # Navigation bar
      HeroSection.tsx    # Landing page hero
      SearchModal.tsx    # Command palette search
      CodeResultCard.tsx # Syntax-highlighted result
      StatsBar.tsx       # Carbon stats footer
      IndexModal.tsx     # Indexing results dialog
    api.ts              # API client
    App.tsx             # Root component
```

## License

MIT
