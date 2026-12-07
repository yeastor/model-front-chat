
const lawTarget = /^(?:https?:\/\/(?:localhost|127\.0\.0\.1|(?:www\.)?aizashchita\.ru)(?::\d+)?)?(\/laws\/[a-z0-9._/-]+\.html(?:#[\p{L}\p{N}._:-]+)?)$/iu;
const lawAnchor = /<a\b[^>]*?\shref\s*=\s*(["'])([^"'<>]+)\1[^>]*>([\s\S]*?)<\/a>/giu;

function pathOf(target: string): string | undefined {
    const path = lawTarget.exec(target)?.[1];
    return path?.split('/').some(part => part === '..' || part === '.') ? undefined : path;
}

function withoutAddress(text: string, path: string): string {
    return text.replace(/[ \t]*\(([^()\s]+)\)[ \t]*$/u, (suffix, target: string) =>
        pathOf(target) === path ? '' : suffix);
}

function caption(label: string, path: string): string {
    const value = withoutAddress(label, path).trim();
    return pathOf(value) === path ? '' : value;
}

export function normalizeLawLinks(content: string): string {
    if (!content.includes('/laws/')) return content;
    // Older adapters emit plain law rows. Keep the description and make the citation clickable.
    const linked = content.replace(/^([ \t]*(?:[-•][ \t]+)?)([^<\r\n]*?)[ \t]*\(([^()\s]+)\)[ \t]*$/gmu,
        (line, prefix: string, label: string, target: string) => {
            const path = pathOf(target);
            if (!path) return line;
            const titleEnd = label.search(/: | — /u);
            if (titleEnd < 0) return prefix + '<a href="' + path + '">' + label.trim() + '</a>';
            return prefix + '<a href="' + path + '">' + label.slice(0, titleEnd) + '</a>' + label.slice(titleEnd);
        });

    const named = new Set<string>();
    for (const match of linked.matchAll(lawAnchor)) {
        const path = pathOf(match[2]);
        if (path && caption(match[3], path)) named.add(path);
    }

    const rendered = new Set<string>();
    return linked.replace(/(\([ \t]*)?(<a\b[^>]*?\shref\s*=\s*(["'])([^"'<>]+)\3[^>]*>)([\s\S]*?)(<\/a>)([^<\r\n]*)/giu,
        (original, opening: string | undefined, tag: string, _quote: string, href: string, label: string, closing: string, tail: string) => {
            const path = pathOf(href);
            if (!path) return original;
            const title = caption(label, path);
            const after = withoutAddress(tail, path);
            if (!title && (named.has(path) || rendered.has(path))) {
                return opening ? after.replace(/^[ \t]*\)/u, '') : after;
            }
            rendered.add(path);
            return (opening || '') + tag + (title || 'Открыть норму') + closing + after;
        }).replace(/^[ \t]*[-•][ \t]*$/gmu, '');
}
