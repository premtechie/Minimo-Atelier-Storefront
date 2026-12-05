"use client";

import { useEffect } from "react";
import { noteSeen } from "./site-tracking";

/** Marks the collection on screen, so a WhatsApp chat started here names it. Renders nothing. */
export function NoteCollection({ name }: { name: string }) {
  useEffect(() => noteSeen({ collection: name }), [name]);
  return null;
}
