/** Dashed guides and orange crosshairs, as drawn in the Figma frames. */
export const Grid = ({ top = 0 }: { top?: number }) => (
  <div className="grid" style={{ top: `calc(${top} * var(--u))` }} aria-hidden="true">
    <i className="v" style={{ left: 'calc(285.5 * var(--u))' }} /><i className="v" style={{ left: 'calc(1155 * var(--u))' }} />
    <i className="h" style={{ top: 'calc(275 * var(--u))' }} /><i className="h" style={{ top: 'calc(675 * var(--u))' }} />
    {[[285, 276], [1155, 276], [285, 676], [1155, 676]].map(([x, y]) => (
      <b key={`${x}${y}`} style={{ left: `calc(${x - 35} * var(--u))`, top: `calc(${y - 35} * var(--u))` }} />
    ))}
  </div>
)
