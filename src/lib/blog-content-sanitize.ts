import sanitizeHtml from "sanitize-html";
import { toEditorHtml } from "./blog-content-format.cjs";

export function toSafeBlogHtml(content: string) {
  return sanitizeHtml(toEditorHtml(content), {
    allowedTags: [
      "a", "b", "blockquote", "br", "del", "em", "h1", "h2", "h3", "i",
      "li", "ol", "p", "s", "strong", "u", "ul",
    ],
    allowedAttributes: {
      a: ["href", "rel", "target"],
      h1: ["style"],
      h2: ["style"],
      h3: ["style"],
      p: ["style"],
    },
    allowedStyles: {
      h1: { "text-align": [/^(left|center|right|justify)$/] },
      h2: { "text-align": [/^(left|center|right|justify)$/] },
      h3: { "text-align": [/^(left|center|right|justify)$/] },
      p: { "text-align": [/^(left|center|right|justify)$/] },
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    disallowedTagsMode: "discard",
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          ...(attribs.target === "_blank"
            ? { rel: "noopener noreferrer" }
            : {}),
        },
      }),
    },
  });
}
