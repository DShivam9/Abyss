import { COMPONENT_DETAILS } from "./component-details";
import { COMPONENT_IMPORTS } from "./component-imports";
import { ComponentDetail } from "./types";

export function getComponent(slug: string) {
  if (!Object.hasOwn(COMPONENT_DETAILS, slug) || !Object.hasOwn(COMPONENT_IMPORTS, slug)) {
    return { Component: null, meta: null };
  }
  const meta = COMPONENT_DETAILS[slug];
  if (!meta) return { Component: null, meta: null };

  let previewType = meta.previewType;
  if (!previewType) {
    const typeMap: Record<string, ComponentDetail["previewType"]> = {
      scroll: "scroll",
      gallery: "gallery",
      transition: "transition",
      text: "text",
      svg: "svg",
    };
    previewType = typeMap[meta.category] || "shader";
  }

  const Component = COMPONENT_IMPORTS[slug];
  return { Component, meta: { ...meta, previewType } };
}
