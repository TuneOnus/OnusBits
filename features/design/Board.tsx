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

function Canvas({ start, locked, onChange }: { start?: { nodes: Node[]; edges: Edge[] }; locked: boolean; onChange: (nodes: Node[], edges: Edge[]) => void }) {
  const [nodes, setNodes, onNodes] = useNodesState<PartNode>((start?.nodes ?? []).map((n) => ({ id: n.id, type: "part", position: { x: n.x, y: n.y }, data: { part: n.part, label: n.label } })));
  const [edges, setEdges, onEdges] = useEdgesState<{ id: string; source: string; target: string }>((start?.edges ?? []).map((e) => ({ id: `${e.from}-${e.to}`, source: e.from, target: e.to })));
  const [search, setSearch] = useState("");
  const flow = useReactFlow();
  const host = useRef<HTMLDivElement>(null);
  const picked = nodes.filter((n) => n.selected);
  const pickedEdges = edges.filter((e) => (e as { selected?: boolean }).selected);

  useEffect(() => {
    onChange(
      nodes.map((n) => ({ id: n.id, part: n.data.part, label: n.data.label, x: Math.round(n.position.x), y: Math.round(n.position.y) })),
      edges.map((e) => ({ from: e.source, to: e.target })),
    );
  }, [nodes, edges]);

  const add = (part: string) => {
    const box = host.current!.getBoundingClientRect();
    const middle = flow.screenToFlowPosition({ x: box.x + box.width / 2, y: box.y + box.height / 3 });
    const step = (nodes.length % 6) * 36; // so new parts don't hide each other
    setNodes((all) => [
      ...all.map((n) => ({ ...n, selected: false })),
      { id: crypto.randomUUID(), type: "part", selected: true, position: { x: middle.x + step - 90, y: middle.y + step }, data: { part, label: getPart(part)!.label } },
    ]);
  };
  const remove = () => {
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
      <div className="canvas" ref={host}>
        <ReactFlow
          nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={onNodes} onEdgesChange={onEdges}
          onConnect={(c) => c.source !== c.target && setEdges((all) => addEdge(c, all))}
          connectionMode={ConnectionMode.Loose} connectionRadius={36} fitView={Boolean(start?.nodes.length)}
          defaultEdgeOptions={{ markerEnd: { type: MarkerType.ArrowClosed } }}
          nodesDraggable={!locked} nodesConnectable={!locked} deleteKeyCode={locked ? null : ["Backspace", "Delete"]}
        >
          <Background />
          <Controls showInteractive={false} />
        </ReactFlow>
        {!nodes.length && <p className="muted empty">{locked ? "The board opens when you start drawing." : "Pick a part to add it. Drag from a dot on its edge to another part to connect them."}</p>}
        {!locked && nodes.length > 0 && (
          <div className="bar board-tools">
            {picked.length === 1 && (
              <input
                aria-label="Name of this part" maxLength={60} value={picked[0].data.label}
                onChange={(e) => setNodes((all) => all.map((n) => (n.id === picked[0].id ? { ...n, data: { ...n.data, label: e.target.value } } : n)))}
              />
            )}
            {picked.length + pickedEdges.length > 0 && <button className="quiet" onClick={remove}>Remove</button>}
            <button className="quiet" onClick={() => confirm("Remove everything from the board?") && (setNodes([]), setEdges([]))}>Start over</button>
          </div>
        )}
      </div>
    </div>
  );
}

export const Board = (props: Parameters<typeof Canvas>[0]) => <ReactFlowProvider><Canvas {...props} /></ReactFlowProvider>;
