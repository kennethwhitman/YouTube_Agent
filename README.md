# 🚀 YouTube Creator Assistant for Pi Agent

A highly **deterministic**, **context-lean**, and **modularly extendable** TypeScript pipeline to assist in YouTube video creation. This system integrates seamlessly with the **Pi Coding Agent** (ollama version), registering a specialized subagent, custom slash commands, and tools to turn basic video ideas into high-converting competitor-researched titles and hooks.

---

## 🛠️ System Architecture

The project separates **deterministic operations** (scraping and formatting YouTube research) from **LLM-driven creative operations** (generating titles and hooks using a focused local Ollama model).

```mermaid
graph TD
    A[User Video Idea] --> B[Pipeline Runner]
    B --> C[YoutubeSearchTask - Deterministic TypeScript]
    C -->|Fetch & Scrape HTML| D[YouTube Search Page]
    D -->|Extract JSON & Format Table| E[Compact Markdown Table]
    E --> F[YoutubeGenerationTask - Local Subagent/LLM]
    F -->|Call Ollama with Minimal Context| G[Ollama gpt-oss]
    G --> H[Final Markdown: Titles & Hooks]
```

---

## 📂 Project Directory Structure

```text
/home/ken/Documents/Active/pi/youtube-creator/
├── README.md                      # Project documentation and guide
├── package.json                   # Project scripts and local type dependencies
├── tsconfig.json                  # TypeScript compiler options
├── src/
│   ├── types.ts                   # Strongly-typed interfaces for the Pipeline, Context, and Tasks
│   ├── pipeline.ts                # Generic orchestrator to execute task sequences
│   ├── test-run.ts                # Standalone CLI test runner to run the pipeline independently
│   └── tasks/
│       ├── youtube-search.ts      # Deterministic YouTube fetch & parsing scraper
│       └── youtube-generate.ts    # Dynamically-selected local Ollama chat execution task
└── .pi/
    ├── agents/
    │   └── youtube-creator.md     # Subagent definition discovered by the `pi-subagents` extension
    └── extensions/
        └── youtube-creator.ts     # Local Pi Extension (registers `/youtube` and `youtube_create_concept`)
```

---

## ⚙️ How the Core Components Work

### 1. The Core Extensible Pipeline (`src/types.ts`, `src/pipeline.ts`)
The project utilizes a clean **Task-Pipeline design pattern**. The pipeline maintains a sequential list of modular classes implementing the `Task` interface and runs them one by one, sharing a single typed context state.
> [!TIP]
> **Extensibility**: To add a new task (e.g., generating thumbnail descriptions or video scripts), simply create a class implementing the `Task` interface in the `src/tasks/` folder and append it to the pipeline using `.addTask(new MyNewTask())`.

### 2. Deterministic YouTube Scraper (`src/tasks/youtube-search.ts`)
This class queries YouTube for the topic idea. It extracts the raw JSON results from `ytInitialData` within the page source, parses the top 6 videos, and converts them into a compact Markdown table containing titles, view counts, ages, descriptions, and links.
> [!IMPORTANT]
> **Context Window Optimization**: Instead of letting the LLM search the web randomly or importing huge raw HTML page contexts, this deterministic code trims competitors into a highly relevant ~500-token Markdown table. This keeps context extremely lean and response speeds blisteringly fast.

### 3. Dynamic Local Ollama Chat Generation (`src/tasks/youtube-generate.ts`)
This task fetches your current model selection from the Pi session (`ctx.session.model`, `pi.settings.defaultModel`, `PI_MODEL` environment variable, or falls back to `gpt-oss`), formulates a high-converting copywriting prompt containing the competitor Markdown table, and makes a local API call directly to your Ollama service.
> [!NOTE]
> **Experimentation Friendly**: By reading directly from Pi's active session settings, the generation step will automatically adapt to whichever model you have active in the Pi terminal. If local Ollama is unreachable, it outputs a clean markdown fallback showing you the research table and instructions on manual delegation.

### 4. Pi Extension & Command Integration (`.pi/extensions/youtube-creator.ts`)
A custom project-local extension that exposes our pipeline directly to your Pi shell:
*   **Tool (`youtube_create_concept`)**: Enables the Pi agent to run the YouTube research autonomously.
*   **Command (`/youtube <your topic>`)**: A custom slash command. You can type `/youtube Build a SaaS in 24 hours` in the Pi console to see real-time pipeline status and get suggested titles and hooks instantly.

### 5. Specialized Subagent (`.pi/agents/youtube-creator.md`)
A markdown subagent definition file. When Pi boots in this directory, the `pi-subagents` extension will automatically discover and load the `youtube-creator` agent, making it available for delegation workflows.

---

## 🚀 How to Execute and Verify

### Step 1: Install Dependencies
Navigate to your workspace directory and install the necessary package types and compiler tools:
```bash
npm install
```

### Step 2: Test Standalone (No Pi CLI required)
Verify that the scraper and dynamic Ollama call work end-to-end:
```bash
# Run with default 'gpt-oss' model:
npm run test-pipeline "How to build an AI coding agent from scratch"

# Run and experiment with a different local Ollama model (e.g. llama3):
PI_MODEL=llama3 npm run test-pipeline "How to build an AI coding agent from scratch"
```

### Step 3: Run inside Pi Agent
Boot up your global Pi coding agent in this workspace folder:
```bash
pi
```
Inside the interactive Pi terminal, test the registered slash command:
```text
/youtube Building high-performance TypeScript APIs
```
Or, ask the parent agent in natural language:
```text
Research my video idea about Next.js databases and suggest some hooks
```
Pi will automatically trigger the custom `youtube_create_concept` tool, execute your deterministic TypeScript search, query your active Ollama model, and print a stunning, structured Markdown report!
