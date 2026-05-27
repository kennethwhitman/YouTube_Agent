import { Task, PipelineContext, YoutubeVideo } from "../types";

export class YoutubeSearchTask implements Task {
  name = "YoutubeSearch";
  description = "Deterministically queries YouTube and parses top competitor video results.";

  async run(context: PipelineContext): Promise<PipelineContext> {
    const query = context.youtubeQuery || context.originalIdea;
    console.log(`🔍 Querying YouTube for: "${query}"...`);

    // Fetch video results filter (sp=EgIQAQ%3D%3D enforces videos only)
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=EgIQAQ%253D%253D`;
    
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9"
        }
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch YouTube results: ${response.statusText}`);
      }
      
      const html = await response.text();
      const videos = this.parseYoutubeHtml(html);
      
      context.searchResults = videos;
      context.markdownResearchTable = this.generateMarkdownTable(videos);
      
      console.log(`📊 Found and parsed ${videos.length} relevant competitor videos.`);
      return context;
    } catch (error) {
      console.error("Failed to perform deterministic YouTube search:", error);
      throw error;
    }
  }

  private parseYoutubeHtml(html: string): YoutubeVideo[] {
    const videos: YoutubeVideo[] = [];
    
    // Find the ytInitialData JSON object in the page source
    // It is typically assigned to a variable in a script block: ytInitialData = {...};
    const match = html.match(/ytInitialData\s*=\s*({.+?});/);
    if (!match) {
      console.warn("⚠️ Could not find ytInitialData in HTML source.");
      return videos;
    }
    
    try {
      const data = JSON.parse(match[1]);
      const contents = data.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents;
      
      if (!contents || !Array.isArray(contents)) {
        console.warn("⚠️ ytInitialData structure was unexpected or empty.");
        return videos;
      }
      
      for (const item of contents) {
        if (item.videoRenderer) {
          const vr = item.videoRenderer;
          
          // Safely resolve nested fields
          const title = vr.title?.runs?.[0]?.text || "Unknown Title";
          const channel = vr.ownerText?.runs?.[0]?.text || "Unknown Channel";
          const views = vr.viewCountText?.simpleText || vr.shortViewCountText?.runs?.[0]?.text || "0 views";
          const published = vr.publishedTimeText?.simpleText || "Unknown Date";
          
          // Truncate descriptions to keep LLM context light
          let description = vr.detailedMetadataSnippets?.[0]?.snippetText?.runs?.map((r: any) => r.text).join('') || 
                              vr.descriptionSnippet?.runs?.[0]?.text || "";
          description = description.replace(/\s+/g, ' ').trim();
          if (description.length > 150) {
            description = description.substring(0, 147) + "...";
          }
          
          const videoId = vr.videoId;
          const url = `https://www.youtube.com/watch?v=${videoId}`;
          
          videos.push({ title, channel, views, published, description, url });
          
          // Cap at 6 results to maintain ultra-short context window
          if (videos.length >= 6) break;
        }
      }
    } catch (e) {
      console.error("Failed to parse ytInitialData JSON:", e);
    }
    
    return videos;
  }

  private generateMarkdownTable(videos: YoutubeVideo[]): string {
    if (videos.length === 0) {
      return "No competitor video search results could be extracted.";
    }
    
    let table = "| Title | Channel | Views | Published | Snippet | Link |\n";
    table += "| :--- | :--- | :--- | :--- | :--- | :--- |\n";
    
    for (const v of videos) {
      // Escape pipe characters in fields to prevent breaking markdown formatting
      const cleanTitle = v.title.replace(/\|/g, "\\|");
      const cleanChannel = v.channel.replace(/\|/g, "\\|");
      const cleanDesc = v.description.replace(/\|/g, "\\|");
      
      table += `| **${cleanTitle}** | ${cleanChannel} | ${v.views} | ${v.published} | ${cleanDesc} | [Watch](${v.url}) |\n`;
    }
    
    return table;
  }
}
