import { parse as parseYaml } from "yaml";

// The renderer and media pipeline must agree on publication status.
/** @param {string} source */
export function parseProjectFile(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new Error("Project files must begin with YAML frontmatter.");
  return { data: parseYaml(match[1]), content: match[2] };
}

export function publishedProjects(projects) {
  const ordered = projects.filter(project => project.published === true)
    .sort((a, b) => a.order - b.order);
  const seen = new Map();
  for (const { order, slug } of ordered) {
    if (seen.has(order)) throw new Error(`Duplicate project order ${order}: ${seen.get(order)} and ${slug}`);
    seen.set(order, slug);
  }
  return ordered;
}

export function listedProjects(projects) {
  return projects.filter(project => project.published === true && project.featured !== false);
}
