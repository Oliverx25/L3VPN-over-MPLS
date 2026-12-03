import { interpolate, useCurrentFrame } from "remotion";
import { nodeById, pathA, straightLinks, bypassLinks, topoNodes, type TopoNode } from "../data/topology";
import { mono, sans } from "../fonts";
import { theme } from "../theme";

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

const strokeFor = (node: TopoNode) => {
  if (node.company === "A") {
    return theme.clientA;
  }
  if (node.company === "B") {
    return theme.clientB;
  }
  if (node.role === "p") {
    return theme.transport;
  }
  return theme.ink;
};

const toneColor = (tone: "a" | "b" | "core") => {
  if (tone === "a") {
    return theme.clientA;
  }
  if (tone === "b") {
    return theme.clientB;
  }
  return "#dbe4ef";
};

const pointOnPath = (t: number) => {
  const points = pathA.map((id) => nodeById[id]);
  const scaled = Math.min(1, Math.max(0, t)) * (points.length - 1);
  const index = Math.min(points.length - 2, Math.floor(scaled));
  const local = scaled - index;
  const from = points[index];
  const to = points[index + 1];
  return {
    x: from.x + (to.x - from.x) * local,
    y: from.y + (to.y - from.y) * local,
  };
};

const Chassis = ({ node }: { node: TopoNode }) => {
  const stroke = strokeFor(node);
  const width = node.role === "pc" || node.role === "srv" ? 108 : 118;
  const height = 52;
  const x = node.x - width / 2;
  const y = node.y - height / 2;
  const ports = node.role === "pc" || node.role === "srv" ? 0 : 5;

  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={2} fill={theme.chassis} stroke={stroke} strokeWidth={2} />
      {Array.from({ length: ports }, (_, index) => (
        <rect
          key={index}
          x={x + 14 + index * 18}
          y={y + height - 12}
          width={10}
          height={5}
          fill={stroke}
          opacity={0.9}
        />
      ))}
      {node.role === "pc" || node.role === "srv" ? (
        <rect x={x + 10} y={y + 10} width={width - 20} height={height - 20} fill="none" stroke={stroke} strokeWidth={1.25} opacity={0.7} />
      ) : (
        <circle cx={x + width - 14} cy={y + 12} r={3} fill={stroke} />
      )}
      <text
        x={node.x}
        y={node.y + 46}
        textAnchor="middle"
        fill={theme.ink}
        fontFamily={sans}
        fontSize={24}
        fontWeight={600}
      >
        {node.label}
      </text>
      <text x={node.x} y={node.y + 70} textAnchor="middle" fill={theme.muted} fontFamily={mono} fontSize={16}>
        {node.sub}
      </text>
    </g>
  );
};

export const TopologyDiagram = () => {
  const frame = useCurrentFrame();
  const coreIn = interpolate(frame, [8, 36], [0, 1], clamp);
  const accessA = interpolate(frame, [36, 78], [0, 1], clamp);
  const bypassIn = interpolate(frame, [70, 110], [0, 1], clamp);
  const companyB = interpolate(frame, [430, 500], [0, 1], clamp);
  const travel = interpolate(frame, [100, 400], [0, 1], clamp);
  const packetOpacity = interpolate(frame, [96, 112, 430, 470], [0, 1, 1, 0], clamp);
  const packet = pointOnPath(travel);

  const groupOpacity = (tone: "a" | "b" | "core") => {
    if (tone === "core") {
      return coreIn;
    }
    if (tone === "a") {
      return accessA;
    }
    return companyB;
  };

  const nodeOpacity = (node: TopoNode) => {
    if (node.company === "B") {
      return companyB;
    }
    if (node.role === "pe" || node.role === "p") {
      return coreIn;
    }
    return accessA;
  };

  return (
    <svg viewBox="0 0 1760 620" width={1760} height={620} style={{ position: "absolute", left: 80, top: 210 }}>
      {straightLinks.map((link) => {
        const from = nodeById[link.a];
        const to = nodeById[link.b];
        const opacity = groupOpacity(link.tone);
        const midX = (from.x + to.x) / 2;
        const midY = (from.y + to.y) / 2;
        return (
          <g key={link.id} opacity={opacity}>
            <line
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke={toneColor(link.tone)}
              strokeWidth={link.tone === "core" ? 3 : 2}
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={interpolate(frame, [12, 70], [1, 0], clamp)}
            />
            {link.label ? (
              <text x={midX} y={midY - 18} textAnchor="middle" fill={theme.muted} fontFamily={mono} fontSize={16}>
                {link.label}
              </text>
            ) : null}
          </g>
        );
      })}

      {bypassLinks.map((link) => {
        const from = nodeById[link.a];
        const to = nodeById[link.b];
        const cx = (from.x + to.x) / 2;
        const cy = (from.y + to.y) / 2 + link.dy;
        const labelX = 0.25 * from.x + 0.5 * cx + 0.25 * to.x;
        const labelY = 0.25 * from.y + 0.5 * cy + 0.25 * to.y;
        return (
          <g key={link.id} opacity={bypassIn * 0.85}>
            <path
              d={`M ${from.x} ${from.y} Q ${cx} ${cy} ${to.x} ${to.y}`}
              fill="none"
              stroke={theme.faint}
              strokeWidth={1.75}
              strokeDasharray="7 8"
            />
            <text x={labelX} y={labelY} textAnchor="middle" fill={theme.faint} fontFamily={mono} fontSize={16}>
              {link.cost}
            </text>
          </g>
        );
      })}

      {topoNodes.map((node) => (
        <g key={node.id} opacity={nodeOpacity(node)}>
          <Chassis node={node} />
        </g>
      ))}

      <g opacity={packetOpacity} transform={`translate(${packet.x} ${packet.y})`}>
        <circle r={15} fill={theme.clientA} />
        <text y={5} textAnchor="middle" fill="#ffffff" fontFamily={sans} fontSize={16} fontWeight={600}>
          A
        </text>
      </g>
    </svg>
  );
};
