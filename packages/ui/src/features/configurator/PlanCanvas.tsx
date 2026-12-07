import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Box, IconButton, Paper, Tooltip, Typography } from '@mui/material';
import CenterFocusStrongIcon from '@mui/icons-material/CenterFocusStrong';
import { Circle, Layer, Line, Shape, Stage, Text } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import type { Stage as KonvaStage } from 'konva/lib/Stage';
import {
  addDoor,
  addPartition,
  distance,
  findPartition,
  partitionLength,
  pointAlong,
  projectOffset,
  snapToGrid,
  translatePartition,
  updatePartition,
  type DesignDocument,
  type Partition,
  type Point,
} from '@configurator/shared';
import { useElementSize } from '../../lib/useElementSize';
import { commitResult, useEditor, type Selection, type Tool } from './editor-store';
import { GRID_SNAP_MM, NEW_ITEM_DEFAULTS } from './editor-settings';
import { snapPoint } from './snapping';
import { fitView, gridSpacing, toWorld, zoomAt, type View } from './view';

/**
 * 2D plan editor. Renders the DesignDocument from the editor store; it owns only transient
 * interaction state (viewport, cursor, in-progress drawing/dragging). Edits go through
 * the pure domain operations in @configurator/shared and are committed on gesture end.
 */

// Brand-aligned plan colours. Partitions and doors meet 3:1 (WCAG 1.4.11) against the canvas.
// Selection stays blue on purpose: orange doors vs blue selection is distinguishable for
// colour-blind users, where orange vs a darker orange would not be.
const COLORS = {
  partition: '#2E2E2E', // 13:1
  door: '#BF4A0B', // 4.9:1
  selected: '#1565C0', // 5.6:1
  preview: '#1565C0',
  gridMinor: '#EFEFEF',
  gridMajor: '#D9D9D9',
};

type Handle = 'start' | 'end';
type HandleDraft = { partitionId: string; handle: Handle; point: Point } | null;
type DragEvt = KonvaEventObject<DragEvent>;
type ClickEvt = KonvaEventObject<MouseEvent>;

export function PlanCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<KonvaStage>(null);
  const size = useElementSize(containerRef);

  // Zustand subscriptions: the canvas re-renders when the document, tool or selection changes.
  // Event handlers below read via useEditor.getState() so they always see the latest state
  // without needing these values as useCallback dependencies.
  const doc = useEditor((s) => s.doc);
  const tool = useEditor((s) => s.tool);
  const selection = useEditor((s) => s.selection);

  const [view, setView] = useState<View>({ x: 80, y: 80, scale: 0.08 });
  const viewRef = useRef(view);
  viewRef.current = view;

  const [cursor, setCursor] = useState<Point | null>(null);
  const [drawStart, setDrawStart] = useState<Point | null>(null);
  const [draft, setDraft] = useState<HandleDraft>(null);

  // Fit the loaded design once the container has a size.
  const fitted = useRef(false);
  useEffect(() => {
    if (fitted.current || size.width === 0 || size.height === 0) return;
    fitted.current = true;
    setView(fitView(useEditor.getState().doc, size.width, size.height));
  }, [size.width, size.height]);

  useEffect(() => setDrawStart(null), [tool]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawStart(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const pointerWorld = useCallback((): Point | null => {
    const pos = stageRef.current?.getPointerPosition();
    return pos ? toWorld(viewRef.current, pos) : null;
  }, []);

  // ── Stage events ───────────────────────────────────────────────────────────

  const handleWheel = (e: KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const pos = stageRef.current?.getPointerPosition();
    if (!pos) return;
    setView((v) => zoomAt(v, pos, e.evt.deltaY < 0 ? 1.1 : 1 / 1.1));
  };

  const handleMouseMove = (e: ClickEvt) => {
    const world = pointerWorld();
    if (!world) return;
    setCursor(
      tool === 'partition'
        ? snapPoint(world, { doc, scale: view.scale, from: drawStart, orthogonal: !e.evt.shiftKey })
        : world,
    );
  };

  const handleStageClick = (e: ClickEvt) => {
    if (e.evt.button !== 0) return;
    const world = pointerWorld();
    if (!world) return;

    if (tool === 'partition') {
      const point = snapPoint(world, { doc, scale: view.scale, from: drawStart, orthogonal: !e.evt.shiftKey });
      if (!drawStart) {
        setDrawStart(point);
        return;
      }
      if (distance(drawStart, point) === 0) return;
      const created = commitResult(
        addPartition(doc, {
          id: crypto.randomUUID(),
          start: drawStart,
          end: point,
          height: NEW_ITEM_DEFAULTS.partitionHeight,
        }),
      );
      // Chain: the next partition starts where this one ended.
      if (created) setDrawStart(point);
      return;
    }

    if (tool === 'select' && e.target === e.target.getStage()) useEditor.getState().select(null);
  };

  const handleStageDrag = (e: DragEvt) => {
    const stage = stageRef.current;
    if (!stage || e.target !== stage) return;
    setView((v) => ({ ...v, x: stage.x(), y: stage.y() }));
  };

  // ── Element events (stable, so the plan layer can be memoised) ─────────────

  const placeDoor = useCallback(
    (partition: Partition) => {
      const world = pointerWorld();
      if (!world) return;
      const { doc: current, notify, select } = useEditor.getState();
      const length = partitionLength(partition);
      const width = NEW_ITEM_DEFAULTS.doorWidth;
      if (length < width) {
        notify(`This partition (${Math.round(length)} mm) is shorter than the default door width (${width} mm).`);
        return;
      }
      const centre = projectOffset(partition.start, partition.end, world);
      const offset = Math.min(Math.max(Math.round(centre - width / 2), 0), Math.floor(length - width));
      const door = {
        id: crypto.randomUUID(),
        partitionId: partition.id,
        offset,
        width,
        height: NEW_ITEM_DEFAULTS.doorHeight,
      };
      if (commitResult(addDoor(current, door))) select({ kind: 'door', id: door.id });
    },
    [pointerWorld],
  );

  const handlePartitionClick = useCallback(
    (e: ClickEvt, partition: Partition) => {
      // Read tool and select() from the store at click time. Using `tool` from render would force this
      // callback to change on every tool switch and re-render the memoised PlanLayer.
      const { tool: activeTool, select } = useEditor.getState();
      if (activeTool === 'partition') return; // bubble to the stage: keep drawing
      e.cancelBubble = true;
      if (activeTool === 'select') select({ kind: 'partition', id: partition.id });
      else placeDoor(partition);
    },
    [placeDoor],
  );

  const handleDoorClick = useCallback((e: ClickEvt, doorId: string) => {
    if (useEditor.getState().tool === 'partition') return;
    e.cancelBubble = true;
    useEditor.getState().select({ kind: 'door', id: doorId });
  }, []);

  const handlePartitionDragEnd = useCallback((e: DragEvt, partitionId: string) => {
    e.cancelBubble = true;
    const node = e.target;
    const delta = snapToGrid({ x: node.x(), y: node.y() }, GRID_SNAP_MM);
    node.position({ x: 0, y: 0 }); // geometry lives in the document, not the node offset
    if (delta.x !== 0 || delta.y !== 0) {
      commitResult(translatePartition(useEditor.getState().doc, partitionId, delta));
    }
  }, []);

  const handleHandleDragMove = useCallback((e: DragEvt, partitionId: string, handle: Handle) => {
    e.cancelBubble = true;
    const current = useEditor.getState().doc;
    const partition = findPartition(current, partitionId);
    if (!partition) return;
    const point = snapPoint(
      { x: e.target.x(), y: e.target.y() },
      {
        doc: current,
        scale: viewRef.current.scale,
        from: handle === 'start' ? partition.end : partition.start,
        orthogonal: !e.evt.shiftKey,
        excludePartitionId: partitionId,
      },
    );
    e.target.position(point);
    setDraft({ partitionId, handle, point });
  }, []);

  const handleHandleDragEnd = useCallback((e: DragEvt, partitionId: string, handle: Handle) => {
    e.cancelBubble = true;
    setDraft(null);
    const current = useEditor.getState().doc;
    const partition = findPartition(current, partitionId);
    if (!partition) return;
    const point = { x: e.target.x(), y: e.target.y() };
    const ok = commitResult(
      updatePartition(current, partitionId, handle === 'start' ? { start: point } : { end: point }),
    );
    if (!ok) e.target.position(partition[handle]); // snap the handle back
  }, []);

  const fit = () => setView(fitView(doc, size.width, size.height));

  return (
    <Box
      ref={containerRef}
      role="region"
      aria-label="Floor plan canvas"
      aria-describedby="plan-canvas-hint"
      sx={{
        position: 'relative',
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        overflow: 'hidden',
        bgcolor: '#FCFCFC',
        cursor: tool === 'select' ? 'default' : 'crosshair',
      }}
    >
      {size.width > 0 && (
        <Stage
          ref={stageRef}
          width={size.width}
          height={size.height}
          x={view.x}
          y={view.y}
          scaleX={view.scale}
          scaleY={view.scale}
          draggable={tool === 'select'}
          onWheel={handleWheel}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setCursor(null)}
          onClick={handleStageClick}
          onContextMenu={(e) => {
            e.evt.preventDefault();
            setDrawStart(null);
          }}
          onDragMove={handleStageDrag}
          onDragEnd={handleStageDrag}
        >
          <GridLayer view={view} width={size.width} height={size.height} />
          <PlanLayer
            doc={doc}
            scale={view.scale}
            selection={selection}
            tool={tool}
            draft={draft}
            onPartitionClick={handlePartitionClick}
            onDoorClick={handleDoorClick}
            onPartitionDragEnd={handlePartitionDragEnd}
            onHandleDragMove={handleHandleDragMove}
            onHandleDragEnd={handleHandleDragEnd}
          />
          {tool === 'partition' && cursor && <DrawPreview start={drawStart} cursor={cursor} scale={view.scale} />}
        </Stage>
      )}

      <Tooltip title="Fit to design">
        <IconButton
          aria-label="Fit to design"
          onClick={fit}
          sx={{ position: 'absolute', top: 12, right: 12, bgcolor: 'background.paper', boxShadow: 1, '&:hover': { bgcolor: 'background.paper', color: 'primary.main' } }}
        >
          <CenterFocusStrongIcon />
        </IconButton>
      </Tooltip>

      <Paper
        variant="outlined"
        sx={{ position: 'absolute', left: 12, bottom: 12, px: 1.5, py: 0.5, display: 'flex', gap: 2, alignItems: 'center' }}
      >
        <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
          {cursor ? `X ${Math.round(cursor.x)}  Y ${Math.round(cursor.y)} mm` : '—'}
        </Typography>
        <Typography id="plan-canvas-hint" variant="caption" color="text.secondary">
          {TOOL_HINTS[tool]}
        </Typography>
      </Paper>
    </Box>
  );
}

const TOOL_HINTS: Record<Tool, string> = {
  select: 'Click to select · drag empty space to pan · scroll to zoom',
  partition: 'Click to place points · Shift = free angle · Esc / right-click to finish',
  door: 'Click a partition to insert a door',
};

// ── Layers ───────────────────────────────────────────────────────────────────

const GridLayer = memo(function GridLayer({ view, width, height }: { view: View; width: number; height: number }) {
  return (
    <Layer listening={false}>
      <Shape
        sceneFunc={(ctx) => {
          const left = -view.x / view.scale;
          const top = -view.y / view.scale;
          const right = left + width / view.scale;
          const bottom = top + height / view.scale;
          const minor = gridSpacing(view.scale);
          const draw = (step: number, color: string) => {
            ctx.beginPath();
            for (let x = Math.ceil(left / step) * step; x <= right; x += step) {
              ctx.moveTo(x, top);
              ctx.lineTo(x, bottom);
            }
            for (let y = Math.ceil(top / step) * step; y <= bottom; y += step) {
              ctx.moveTo(left, y);
              ctx.lineTo(right, y);
            }
            ctx.setAttr('strokeStyle', color);
            ctx.setAttr('lineWidth', 1 / view.scale);
            ctx.stroke();
          };
          draw(minor, COLORS.gridMinor);
          draw(minor * 10, COLORS.gridMajor);
        }}
      />
    </Layer>
  );
});

interface PlanLayerProps {
  doc: DesignDocument;
  scale: number;
  selection: Selection;
  tool: Tool;
  draft: HandleDraft;
  onPartitionClick: (e: ClickEvt, partition: Partition) => void;
  onDoorClick: (e: ClickEvt, doorId: string) => void;
  onPartitionDragEnd: (e: DragEvt, partitionId: string) => void;
  onHandleDragMove: (e: DragEvt, partitionId: string, handle: Handle) => void;
  onHandleDragEnd: (e: DragEvt, partitionId: string, handle: Handle) => void;
}

const PlanLayer = memo(function PlanLayer({
  doc,
  scale,
  selection,
  tool,
  draft,
  onPartitionClick,
  onDoorClick,
  onPartitionDragEnd,
  onHandleDragMove,
  onHandleDragEnd,
}: PlanLayerProps) {
  /** Convert a constant on-screen size (px) to world units (mm). */
  const px = (n: number) => n / scale;

  const geometry = (p: Partition) => ({
    start: draft?.partitionId === p.id && draft.handle === 'start' ? draft.point : p.start,
    end: draft?.partitionId === p.id && draft.handle === 'end' ? draft.point : p.end,
  });

  const selectedPartition = selection?.kind === 'partition' ? findPartition(doc, selection.id) : undefined;

  return (
    <Layer>
      {doc.partitions.map((p) => {
        const { start, end } = geometry(p);
        const selected = selectedPartition?.id === p.id;
        return (
          <Line
            key={p.id}
            points={[start.x, start.y, end.x, end.y]}
            stroke={selected ? COLORS.selected : COLORS.partition}
            strokeWidth={px(6)}
            hitStrokeWidth={px(18)}
            lineCap="round"
            draggable={tool === 'select' && selected}
            onClick={(e) => onPartitionClick(e, p)}
            onDragEnd={(e) => onPartitionDragEnd(e, p.id)}
          />
        );
      })}

      {doc.doors.map((d) => {
        const host = findPartition(doc, d.partitionId);
        if (!host) return null;
        const { start, end } = geometry(host);
        const a = pointAlong(start, end, d.offset);
        const b = pointAlong(start, end, d.offset + d.width);
        const selected = selection?.kind === 'door' && selection.id === d.id;
        return (
          <Line
            key={d.id}
            points={[a.x, a.y, b.x, b.y]}
            stroke={selected ? COLORS.selected : COLORS.door}
            strokeWidth={px(10)}
            hitStrokeWidth={px(18)}
            onClick={(e) => onDoorClick(e, d.id)}
          />
        );
      })}

      {selectedPartition &&
        tool === 'select' &&
        (['start', 'end'] as const).map((handle) => {
          const point = selectedPartition[handle];
          return (
            <Circle
              key={`${selectedPartition.id}-${handle}`}
              x={point.x}
              y={point.y}
              radius={px(7)}
              fill="#ffffff"
              stroke={COLORS.selected}
              strokeWidth={px(2)}
              draggable
              onDragMove={(e) => onHandleDragMove(e, selectedPartition.id, handle)}
              onDragEnd={(e) => onHandleDragEnd(e, selectedPartition.id, handle)}
            />
          );
        })}
    </Layer>
  );
});

function DrawPreview({ start, cursor, scale }: { start: Point | null; cursor: Point; scale: number }) {
  const px = (n: number) => n / scale;
  return (
    <Layer listening={false}>
      {start && (
        <>
          <Line
            points={[start.x, start.y, cursor.x, cursor.y]}
            stroke={COLORS.preview}
            strokeWidth={px(4)}
            dash={[px(8), px(6)]}
          />
          <Circle x={start.x} y={start.y} radius={px(4)} fill={COLORS.preview} />
          <Text
            x={cursor.x + px(12)}
            y={cursor.y + px(12)}
            text={`${Math.round(distance(start, cursor))} mm`}
            fontSize={px(12)}
            fill={COLORS.preview}
          />
        </>
      )}
      <Circle x={cursor.x} y={cursor.y} radius={px(4)} stroke={COLORS.preview} strokeWidth={px(1.5)} />
    </Layer>
  );
}
