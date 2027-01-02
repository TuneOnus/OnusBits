"use client";
import "@xyflow/react/dist/style.css";
import {
  addEdge, Background, ConnectionMode, Controls, Handle, MarkerType, type Node as FlowNode, type NodeProps, Position, ReactFlow,
  ReactFlowProvider, useEdgesState, useNodesState, useReactFlow,
} from "@xyflow/react";
import { useEffect, useRef, useState } from "react";
import { getPart, partGroups } from "./parts";
import type { Edge, Node } from "./types";

type PartNode = FlowNode<{ part: string; label: string }>;

const sides = [Position.Top, Position.Right, Position.Bottom, Position.Left];
const Box = ({ data }: NodeProps<PartNode>) => (
  <div className="box" data-group={partGroups.findIndex((g) => g.name === getPart(data.part)!.group)}>
    {data.label}
    {sides.map((s) => <Handle key={s} id={s} type="source" position={s} />)}
  </div>
);
const nodeTypes = { part: Box };

type Place = { x: number; y: number };
/** The sides that face each other, so a line doesn't run around the boxes. */
const facing = (a: Place, b: Place) => {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const [sourceHandle, targetHandle] = Math.abs(dx) > 150
    ? (dx > 0 ? [Position.Right, Position.Left] : [Position.Left, Position.Right])
    : (dy > 0 ? [Position.Bottom, Position.Top] : [Position.Top, Position.Bottom]);
  return { sourceHandle, targetHandle };
};

function Canvas({ start, locked, onChange }: { start?: { nodes: Node[]; edges: Edge[] }; locked: boolean; onChange: (nodes: Node[], edges: Edge[]) => void }) {
  const [nodes, setNodes, onNodes] = useNodesState<PartNode>((start?.nodes ?? []).map((n) => ({ id: n.id, type: "part", position: { x: n.x, y: n.y }, data: { part: n.part, label: n.label } })));
  const [edges, setEdges, onEdges] = useEdgesState<{ id: string; source: string; target: string }>((start?.edges ?? []).map((e) => ({ id: `${e.from}-${e.to}`, source: e.from, target: e.to })));
  const [search, setSearch] = useState("");
  const flow = useReactFlow();
  const host = useRef<HTMLDivElement>(null);
  const [from, setFrom] = useState<string | null>(null); // the part that waits for a tap on the next one
  const picked = nodes.filter((n) => n.selected);
  const pickedEdges = edges.filter((e) => (e as { selected?: boolean }).selected);
  const past = useRef<{ nodes: PartNode[]; edges: typeof edges }[]>([]);
  const [steps, setSteps] = useState(0); // how many changes Undo can take back
  const renaming = useRef<string | null>(null); // so that a whole new name is one step, not one per letter

  /** Called just before a change, so that Undo can come back to this. */
  const remember = () => {
    past.current = [...past.current.slice(-49), { nodes, edges }];
    renaming.current = null;
    setSteps(past.current.length);
  };
  const undo = () => {
    const last = past.current.pop();
    if (!last) return;
    setSteps(past.current.length);
    setNodes(last.nodes.map((n) => ({ ...n, selected: false, dragging: false })));
    setEdges(last.edges.map((e) => ({ ...e, selected: false })));
    renaming.current = null;
    setFrom(null);
  };
  const connect = (edge: Parameters<typeof addEdge>[0]) => {
    const next = addEdge(edge, edges);
    if (next.length === edges.length) return; // the line is already there
    remember();
    setEdges(next as typeof edges);
  };

  useEffect(() => {
    if (locked) return;
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== "z") return;
      // In a text box, the browser's own undo is the one that is wanted.
      if ((e.target as Element).closest?.("input, textarea, [contenteditable='true']")) return;
      e.preventDefault();
      undo();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  useEffect(() => {
    onChange(
      nodes.map((n) => ({ id: n.id, part: n.data.part, label: n.data.label, x: Math.round(n.position.x), y: Math.round(n.position.y) })),
      edges.map((e) => ({ from: e.source, to: e.target })),
    );
  }, [nodes, edges]);

  const add = (part: string) => {
    const box = host.current!.getBoundingClientRect();
    // The first free place on the visible board, in columns, so that new parts don't hide each other.
    const top = box.width < 500 ? 125 : 80; // below the tools, which take two lines on a phone
    const rows = Math.max(1, Math.floor((box.height - top) / 90));
    const columns = Math.max(1, Math.floor((box.width - 30) / 190));
    const places = Array.from({ length: rows * columns }, (_, i) =>
      flow.screenToFlowPosition({ x: box.x + 30 + Math.floor(i / rows) * 190, y: box.y + top + (i % rows) * 90 }));
    const full = nodes.length % 6 * 36;
    const position = places.find((p) => nodes.every((n) => Math.abs(n.position.x - p.x) > 150 || Math.abs(n.position.y - p.y) > 55))
      ?? { x: places[0].x + full, y: places[0].y + full };
    remember();
    setNodes((all) => [
      ...all.map((n) => ({ ...n, selected: false })),
      { id: crypto.randomUUID(), type: "part", selected: true, position, data: { part, label: getPart(part)!.label } },
    ]);
    setFrom(null);
  };
  const remove = () => {
    remember();
    const gone = new Set(picked.map((n) => n.id));
    setEdges((all) => all.filter((e) => !gone.has(e.source) && !gone.has(e.target) && !pickedEdges.includes(e)));
    setNodes((all) => all.filter((n) => !gone.has(n.id)));
  };

  const words = search.trim().toLowerCase();
  return (
    <div className="board">
      {!locked && (
        <div className="palette">
          <input type="search" aria-label="Find a part" placeholder="Find a part" value={search} onChange={(e) => setSearch(e.target.value)} />
          {words && !partGroups.some((g) => g.parts.some((p) => p.label.toLowerCase().includes(words))) && <p className="muted" role="status">No part has that name.</p>}
          {partGroups.map((g) => {
            const parts = g.parts.filter((p) => p.label.toLowerCase().includes(words));
            return parts.length > 0 && (
              <details key={g.name} open={words !== "" || undefined}>
                <summary>{g.name}</summary>
                {parts.map((p) => <button key={p.id} className="quiet" onClick={() => add(p.id)}>{p.label}</button>)}
              </details>
            );
          })}
        </div>
      )}
      <div className="canvas" ref={host} onKeyDownCapture={(e) => !locked && !e.repeat && e.key.startsWith("Arrow") && (e.target as Element).closest(".react-flow__node") && remember()}>
        <ReactFlow
          nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={onNodes} onEdgesChange={onEdges}
          onNodeClick={(_, n) => {
            if (!from || from === n.id) return;
            const source = nodes.find((x) => x.id === from); // gone if it was deleted meanwhile
            if (source && !edges.some((e) => e.source === from && e.target === n.id)) connect({ source: from, target: n.id, ...facing(source.position, n.position) });
            setFrom(null);
          }}
          onPaneClick={() => setFrom(null)}
          onConnect={(c) => c.source !== c.target && connect(c)}
          onNodeDragStart={remember}
          onBeforeDelete={async (gone) => { if (gone.nodes.length + gone.edges.length) remember(); return true; }}
          connectionMode={ConnectionMode.Loose} connectionRadius={36} fitView={Boolean(start?.nodes.length)}
          defaultEdgeOptions={{ animated: true, markerEnd: { type: MarkerType.ArrowClosed, color: "var(--muted)" } }}
          nodesDraggable={!locked} nodesConnectable={!locked} deleteKeyCode={locked ? null : ["Backspace", "Delete"]}
        >
          <Background />
          <Controls showInteractive={false} />
        </ReactFlow>
        {!nodes.length && (locked
          ? <p className="muted empty">The board opens when you start drawing.</p>
          : (
            <div className="muted empty">
              <svg className="how" viewBox="0 0 240 70" aria-hidden="true">
                <path d="M81 35h70" /><path className="tip" d="m145 29 7 6-7 6" />
                <rect x="1" y="17" width="78" height="36" rx="8" /><rect x="159" y="17" width="78" height="36" rx="8" />
                <text x="40" y="40">App</text><text x="198" y="40">Database</text>
                <circle r="9" cx="80" cy="35" />
              </svg>
              <p>Pick a part to add it. To connect two parts, select one, press Connect and choose the other. Or drag from a dot on its edge.</p>
            </div>
          ))}
        {!locked && (nodes.length > 0 || steps > 0) && (
          <div className="bar board-tools">
            {/* Alone while it waits, so that the tools don't cover the part to choose on a phone. */}
            {from && <button className="main" onClick={() => setFrom(null)}>Now choose the other part (cancel)</button>}
            {!from && picked.length === 1 && (
              <input
                aria-label="Name of this part" maxLength={60} value={picked[0].data.label}
                onChange={(e) => {
                  const id = picked[0].id;
                  if (renaming.current !== id) remember();
                  renaming.current = id;
                  setNodes((all) => all.map((n) => (n.id === id ? { ...n, data: { ...n.data, label: e.target.value } } : n)));
                }}
                onBlur={() => (renaming.current = null)}
              />
            )}
            {!from && picked.length === 1 && nodes.length > 1 && <button className="main" onClick={() => setFrom(picked[0].id)}>Connect</button>}
            {!from && picked.length + pickedEdges.length > 0 && <button className="quiet" onClick={remove}>Remove</button>}
            {!from && steps > 0 && <button className="quiet" onClick={undo}>Undo</button>}
            {!from && nodes.length > 0 && <button className="quiet" onClick={() => confirm("Remove everything from the board?") && (remember(), setNodes([]), setEdges([]))}>Start over</button>}
          </div>
        )}
      </div>
    </div>
  );
}

export const Board = (props: Parameters<typeof Canvas>[0]) => <ReactFlowProvider><Canvas {...props} /></ReactFlowProvider>;
