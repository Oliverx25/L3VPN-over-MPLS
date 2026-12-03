import { mono } from "../fonts";
import { theme } from "../theme";

export const RunningHead = ({ section }: { section: string }) => {
  return (
    <div
      style={{
        position: "absolute",
        top: 44,
        left: 80,
        right: 80,
        display: "flex",
        justifyContent: "space-between",
        fontFamily: mono,
        fontSize: 22,
        letterSpacing: "0.16em",
        textTransform: "uppercase",
        color: theme.faint,
      }}
    >
      <span>MPLS-EMPRESARIAL-NOS</span>
      <span>{section}</span>
    </div>
  );
};
