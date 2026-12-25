import rss from "@astrojs/rss";
import { site } from "../data/profile";
import { getPosts } from "../lib/posts";

export async function GET(context) {
  const posts = await getPosts();
  return rss({
    title: "Sohan: Power Platform writing",
    description: "Practical Power Platform insights, tutorials and architecture thinking.",
    site: context.site ?? site.url,
    items: posts.map((p) => ({
      title: p.data.title,
      description: p.data.description,
      pubDate: p.data.pubDate,
      link: `/writing/${p.id}/`,
      categories: [p.data.category, ...p.data.tags],
    })),
    customData: "<language>en-gb</language>",
  });
}
