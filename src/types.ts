export interface PipelineContext {
  originalIdea: string;
  youtubeQuery?: string;
  searchResults?: YoutubeVideo[];
  markdownResearchTable?: string;
  generatedTitlesAndHooks?: string;
  activeModel?: string; // dynamically populated selected model inside Pi
  metadata?: Record<string, any>;
}

export interface YoutubeVideo {
  title: string;
  channel: string;
  views: string;
  published: string;
  description: string;
  url: string;
}

export interface Task {
  name: string;
  description: string;
  run(context: PipelineContext): Promise<PipelineContext>;
}
