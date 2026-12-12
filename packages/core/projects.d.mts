type Entry = { slug: string; order: number; published: boolean; featured?: boolean };
export function parseProjectFile(source: string): { data: ReturnType<typeof import("yaml").parse>; content: string };
export function publishedProjects<T extends Entry>(projects: readonly T[]): T[];
export function listedProjects<T extends Entry>(projects: readonly T[]): T[];
