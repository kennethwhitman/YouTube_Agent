import { Task, PipelineContext } from "../types";

export class YoutubeGenerationTask implements Task {
  name = "YoutubeGeneration";
  description = "Generates high-converting titles and hooks using a focused local LLM call.";

  async run(context: PipelineContext): Promise<PipelineContext> {
    if (!context.markdownResearchTable) {
      throw new Error("No research table found in context. Run YoutubeSearchTask first.");
    }

    // Determine which model to use. Order of preference:
    // 1. Dynamic active model selected inside Pi (passed via context.activeModel)
    // 2. Env variable PI_MODEL
    // 3. Fallback default model 'gpt-oss' from global settings
    const model = context.activeModel || process.env.PI_MODEL || "gpt-oss";
    
    const systemPrompt = `You are a world-class YouTube content strategist and copywriter. Your goal is to analyze competitive research data for a given video topic and write highly engaging, high-converting video titles and hooks.

When given a list of top-performing videos (with their titles, view counts, and ages) and the user's core video idea, your task is to:
1. Analyze what makes the top competitor videos successful (e.g., emotional triggers, curiosity gaps, formatting).
2. Generate 5 unique, click-worthy suggested titles for the new video. Use proven YouTube title formulas.
3. Generate 3 unique video hooks (the first 15-30 seconds of the script).

## Output Format
Your output must be structured and formatted beautifully in Markdown:

### 📊 Competitor Analysis Brief
- **Common Themes**: What topics/angles do most competitors cover?
- **Winning Hooks**: What keywords or emotional triggers are driving the views?

### 🎥 Suggested Titles
1. **[Title 1]** - *Why it works: [1 sentence analysis]*
2. **[Title 2]** - *Why it works: [1 sentence analysis]*
3. **[Title 3]** - *Why it works: [1 sentence analysis]*
4. **[Title 4]** - *Why it works: [1 sentence analysis]*
5. **[Title 5]** - *Why it works: [1 sentence analysis]*

### 🪝 Suggested Hooks
- **Hook 1 (The Curiosity Gap)**:
  > "[Hook script here...]"
- **Hook 2 (The Shocking Stat/Statement)**:
  > "[Hook script here...]"
- **Hook 3 (The Direct Promise)**:
  > "[Hook script here...]"`;

    const userPrompt = `Video Idea: "${context.originalIdea}"

Here is the competitive research table extracted from top YouTube videos:
${context.markdownResearchTable}

Please generate the titles and hooks.`;

    console.log(`🤖 Requesting local Ollama model "${model}"...`);

    try {
      const response = await fetch("http://localhost:11434/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          options: {
            temperature: 0.7
          },
          stream: false
        })
      });

      if (!response.ok) {
        throw new Error(`Ollama chat call failed: ${response.statusText} (${response.status})`);
      }

      const result = await response.json() as { message?: { content?: string } };
      context.generatedTitlesAndHooks = result.message?.content || "";
      return context;
    } catch (error: any) {
      console.warn(`⚠️ Connection to local Ollama failed: ${error.message}`);
      console.warn("Generating detailed fallback instructions for delegation to the subagent instead.");
      
      // Fallback: Return clear instructions so the parent session knows how to delegate
      context.generatedTitlesAndHooks = `### ⚠️ Local Ollama Generation Fallback
Could not connect directly to the local Ollama API on \`http://localhost:11434\`.

Please delegate this generation task to the specialized subagent manually using:
\`\`\`
Use the youtube-creator subagent to generate titles and hooks for the video idea "${context.originalIdea}" based on this research table:

${context.markdownResearchTable}
\`\`\``;
      return context;
    }
  }
}
