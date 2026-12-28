"use client";
import { createElement, useEffect } from "react";

export default function ModelPreview({ src, alt }: { src: string; alt: string }) {
  useEffect(() => { import("@google/model-viewer"); }, []);
  return createElement("model-viewer", {
    src, alt, "camera-controls": true, "auto-rotate": true, "shadow-intensity": "1", class: "viewer",
  });
}
