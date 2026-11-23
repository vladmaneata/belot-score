import type { HistoryRow } from "./types";
export function drowHand(
  row: HistoryRow,
  index: number,
  names: string[],
  isCycleEnd = false,
) {
  if (row.kind === "hand" || row.kind === "blind_hand") {
    return (
      <tr key={index} className={isCycleEnd ? "cycle-end" : undefined}>
        {names.map((name) => (
          <td key={name}>
            {row.declarer === name ? (
              <strong
                className={
                  row.declarer_bolted ? "score-danger" : "score-success"
                }
              >
                {row.declarer_bolted ? "BT" : row.totals[name]}
              </strong>
            ) : (
              row.totals[name]
            )}
          </td>
        ))}
        <td className="hand-value">
          <strong>{row.value}</strong>
        </td>
      </tr>
    );
  } else if (row.kind === "skip") {
    return (
      <tr key={index} className={isCycleEnd ? "cycle-end" : undefined}>
        {names.map((name) => (
          <td key={name}>{row.totals[name]}</td>
        ))}
        <td className="hand-value">
          <strong>PAS</strong>
        </td>
      </tr>
    );
  } else {
    return (
      <tr key={index} className={isCycleEnd ? "cycle-end" : undefined}>
        {names.map((name) => (
          <td key={name}>
            {name == row.player ? (
              <strong className="score-danger">{row.totals[name]}</strong>
            ) : (
              row.totals[name]
            )}
          </td>
        ))}
        <td className="hand-value">
          <strong>-10 </strong>
        </td>
      </tr>
    );
  }
}
