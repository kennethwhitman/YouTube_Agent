import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "@sinclair/typebox";
import { Pipeline } from "../../src/pipeline";
import { YoutubeSearchTask } from "../../src/tasks/youtube-search";
import { YoutubeGenerationTask } from "../../src/tasks/youtube-generate";

export default function youtubeCreatorExtension(pi: ExtensionAPI) {
  // Utility function to get the current model selected in Pi's settings
  const getActiveModel = (ctx: any): string => {
    // Check multiple potential locations in Pi's settings for robustness
    const model = ctx?.session?.model || 
                  pi.settings?.model || 
                  pi.settings?.defaultModel || 
                  process.env.PI_MODEL || 
                  "gpt-oss";
    return model;
  };

  // 1. Register the custom tool to enable Pi to run the research pipeline autonomously
  pi.registerTool({
    name: "youtube_create_concept",
    label: "YouTube Creator Assistant",
    description: "Deterministically searches YouTube for competitor videos and dynamically generates high-converting titles and hooks using the selected local model.",
    parameters: Type.Object({
      videoIdea: Type.String({ description: "The core video idea or topic to research (e.g., 'How to use Docker for local web development')" }),
      searchQuery: Type.Optional(Type.String({ description: "Optional specific search query to run on YouTube. Defaults to the videoIdea if not provided." }))
    }),
    execute: async (args, ctx) => {
      ctx.ui?.notify(`Starting YouTube Creator Pipeline for: "${args.videoIdea}"...`, "info");
      
      const activeModel = getActiveModel(ctx);
      
      const pipeline = new Pipeline()
        .addTask(new YoutubeSearchTask())
        .addTask(new YoutubeGenerationTask());

      try {
        const result = await pipeline.execute({
          originalIdea: args.videoIdea,
          youtubeQuery: args.searchQuery,
          activeModel: activeModel
        });

        return {
          content: `### 🚀 YouTube Video Concept Creator\n\n**Original Idea**: ${args.videoIdea}\n**Selected Model**: \`${activeModel}\`\n\n${result.generatedTitlesAndHooks}`
        };
      } catch (error: any) {
        return {
          content: `❌ Error executing YouTube Creator Pipeline: ${error.message}`
        };
      }
    }
  });

  // 2. Register a convenient slash command /youtube for direct terminal invocation
  pi.registerCommand("youtube", {
    description: "Research a YouTube topic and generate high-converting titles and hooks directly.",
    handler: async (args, ctx) => {
      const videoIdea = args.trim();
      if (!videoIdea) {
        ctx.ui?.notify("Usage: /youtube <video idea>", "error");
        pi.sendMessage({
          customType: "youtube-creator",
          content: "⚠️ Please specify a video topic, for example: `/youtube Building an AI agent with TypeScript`",
          display: true
        });
        return;
      }

      ctx.ui?.notify("Executing YouTube Creator command...", "info");
      
      const activeModel = getActiveModel(ctx);
      pi.sendMessage({
        customType: "youtube-creator",
        content: `🔍 Researching YouTube and generating creative concept using active model: \`${activeModel}\`...`,
        display: true
      });

      const pipeline = new Pipeline()
        .addTask(new YoutubeSearchTask())
        .addTask(new YoutubeGenerationTask());

      try {
        const result = await pipeline.execute({
          originalIdea: videoIdea,
          activeModel: activeModel
        });

        pi.sendMessage({
          customType: "youtube-concept",
          content: `### 🚀 YouTube Video Concept Creator\n\n**Original Idea**: ${videoIdea}\n**Selected Model**: \`${activeModel}\`\n\n${result.generatedTitlesAndHooks}`,
          display: true
        });
      } catch (error: any) {
        ctx.ui?.notify(`Pipeline failed: ${error.message}`, "error");
        pi.sendMessage({
          customType: "youtube-error",
          content: `❌ Error: ${error.message}`,
          display: true
        });
      }
    }
  });
}
