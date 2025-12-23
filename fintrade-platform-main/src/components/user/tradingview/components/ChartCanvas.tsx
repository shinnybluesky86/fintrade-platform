/**
 * Chart Canvas Component
 * Handles the canvas overlay for drawing tools
 */

import type React from "react";
import type { RefObject } from "react";
import { Tool } from "../types";

interface ChartCanvasProps {
  canvasRef: RefObject<HTMLCanvasElement>;
  tool: Tool;
  onClick: (e: React.MouseEvent) => void;
  onMouseDown: (e: React.MouseEvent) => void;
  onMouseMove: (e: React.MouseEvent) => void;
  onMouseUp: () => void;
  onMouseLeave: () => void;
}

export const ChartCanvas: React.FC<ChartCanvasProps> = ({
  canvasRef,
  tool,
  onClick,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  onMouseLeave,
}) => {
  const cursorClass =
    tool === Tool.Crosshair
      ? "cursor-crosshair"
      : tool === Tool.None
      ? "cursor-grab"
      : "cursor-crosshair";

  return (
    <canvas
      ref={canvasRef}
      onClick={onClick}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseLeave}
      className={`absolute inset-0 ${cursorClass} touch-none z-[2] pointer-events-auto`}
    />
  );
};

