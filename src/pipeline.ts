import { PipelineContext, Task } from "./types";

export class Pipeline {
  private tasks: Task[] = [];

  addTask(task: Task): this {
    this.tasks.push(task);
    return this;
  }

  async execute(initialContext: PipelineContext): Promise<PipelineContext> {
    let context = { ...initialContext };
    console.log(`\n🚀 Starting pipeline for: "${context.originalIdea}"`);
    if (context.activeModel) {
      console.log(`🤖 Selected Active Model: ${context.activeModel}`);
    }
    
    for (const task of this.tasks) {
      console.log(`\n⚙️ Running task: ${task.name} - ${task.description}`);
      try {
        context = await task.run(context);
        console.log(`✅ Completed task: ${task.name}`);
      } catch (error) {
        console.error(`❌ Error in task ${task.name}:`, error);
        throw error;
      }
    }
    
    return context;
  }
}
