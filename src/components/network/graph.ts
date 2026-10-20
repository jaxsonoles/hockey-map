import type { GraphNode } from "@/lib/services/teammates";

export const GRAPH_HEIGHT = 600;

/** Link as sent to the client: the per-link stint lists stay on the server. */
export interface CanvasLink {
  source: number;
  target: number;
  weight: number;
}

export interface CanvasGraph {
  centerId: number;
  nodes: GraphNode[];
  links: CanvasLink[];
}
