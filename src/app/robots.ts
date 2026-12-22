import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";

/** Every crawler may read everything. The assistants' crawlers are named so that nobody has to guess whether they are welcome. */
const ASSISTANTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "Claude-SearchBot", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "CCBot", "Amazonbot", "Bytespider", "meta-externalagent", "DuckAssistBot", "MistralAI-User", "cohere-ai", "YouBot", "Google-CloudVertexBot", "Bingbot"];

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/" }, { userAgent: ASSISTANTS, allow: "/" }], sitemap: `${SITE.url}/sitemap.xml`, host: SITE.url };
}
