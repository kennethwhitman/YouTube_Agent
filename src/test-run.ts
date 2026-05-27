import { Pipeline } from "./pipeline";
import { YoutubeSearchTask } from "./tasks/youtube-search";
import { YoutubeGenerationTask } from "./tasks/youtube-generate";

async function main() {
  const idea = process.argv[2] || "How to build a SaaS in 24 hours using NextJS";
  
  const pipeline = new Pipeline()
    .addTask(new YoutubeSearchTask())
    .addTask(new YoutubeGenerationTask());

  try {
    const result = await pipeline.execute({
      originalIdea: idea
    });
    
    console.log("\n==================================================");
    console.log("🎉 PIPELINE COMPLETED SUCCESSFULLY!");
    console.log("==================================================");
    console.log(`Original Idea: ${idea}`);
    console.log("--------------------------------------------------");
    console.log(result.generatedTitlesAndHooks);
    console.log("==================================================");
  } catch (error) {
    console.error("❌ Pipeline execution failed:", error);
    process.exit(1);
  }
}

main();
