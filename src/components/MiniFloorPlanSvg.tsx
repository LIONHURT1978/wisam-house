import { ROOM_TYPE_META } from '../data/iraqDefaults';
import type { HouseTemplate } from '../types/project';

interface MiniFloorPlanSvgProps {
  template: HouseTemplate;
  floor?: number;
  className?: string;
  showLabels?: boolean;
}

export function MiniFloorPlanSvg({
  template,
  floor = 0,
  className = 'w-full h-full',
  showLabels = false,
}: MiniFloorPlanSvgProps) {
  const pad = 12;
  const maxW = 240;
  const maxH = 180;
  const scale = Math.min(
    (maxW - pad * 2) / Math.max(4, template.plotWidth),
    (maxH - pad * 2 - 10) / Math.max(8, template.plotLength)
  );
  const plotPxW = template.plotWidth * scale;
  const plotPxH = template.plotLength * scale;
  const ox = (maxW - plotPxW) / 2;
  const oy = (maxH - plotPxH) / 2 + 6;

  const rooms = template.rooms.filter((r) => r.floor === floor);

  return (
    <svg
      viewBox={`0 0 ${maxW} ${maxH}`}
      className={className}
      role="img"
      aria-label={`مخطط ${template.title}`}
    >
      {/* Blueprint paper subtle background */}
      <rect x={0} y={0} width={maxW} height={maxH} fill="#F4F7F7" />

      {/* Faint architectural grid */}
      {Array.from({ length: 12 }).map((_, i) => (
        <line
          key={`vg-${i}`}
          x1={i * 20}
          y1={0}
          x2={i * 20}
          y2={maxH}
          stroke="#0F5C5C"
          strokeOpacity={0.05}
          strokeWidth={0.6}
        />
      ))}
      {Array.from({ length: 9 }).map((_, i) => (
        <line
          key={`hg-${i}`}
          x1={0}
          y1={i * 20}
          x2={maxW}
          y2={i * 20}
          stroke="#0F5C5C"
          strokeOpacity={0.05}
          strokeWidth={0.6}
        />
      ))}

      {/* Street indicator bar */}
      <rect
        x={ox - 8}
        y={oy - 9}
        width={plotPxW + 16}
        height={6}
        rx={1}
        fill="#CBD5E1"
      />

      {/* Plot boundary */}
      <rect
        x={ox}
        y={oy}
        width={plotPxW}
        height={plotPxH}
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth={1.6}
      />

      {/* Rooms */}
      {rooms.map((room) => {
        const meta = ROOM_TYPE_META[room.type];
        const rx = ox + room.x * scale;
        const ry = oy + room.y * scale;
        const rw = room.width * scale;
        const rh = room.height * scale;
        const canShowText = showLabels && rw >= 30 && rh >= 18;
        return (
          <g key={room.id}>
            <rect
              x={rx}
              y={ry}
              width={rw}
              height={rh}
              fill={meta.fill}
              stroke={meta.stroke}
              strokeWidth={0.9}
              strokeDasharray={room.type === 'lightwell' ? '2 2' : undefined}
            />
            {canShowText && (
              <text
                x={rx + rw / 2}
                y={ry + rh / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={meta.text}
                fontSize={rw >= 48 ? 7.5 : 6}
                fontWeight={600}
              >
                {room.name.length > 10 ? room.name.slice(0, 10) : room.name}
              </text>
            )}
          </g>
        );
      })}

      {/* Dimension badge text */}
      <text
        x={ox + plotPxW / 2}
        y={Math.min(maxH - 3, oy + plotPxH + 11)}
        textAnchor="middle"
        fill="#475569"
        fontSize={8}
        fontFamily="IBM Plex Mono, monospace"
      >
        {template.plotWidth}m × {template.plotLength}m
      </text>
    </svg>
  );
}
