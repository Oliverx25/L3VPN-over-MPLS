import { LinkArrow, NetNode } from "./NetworkIcons";

export function TopologyCorp() {
  return (
    <div className="topo-row" aria-label="Topología MPLS-CORP">
      <NetNode label="CE1" role="ce" />
      <LinkArrow label="CUST" />
      <NetNode label="PE1" role="pe" />
      <LinkArrow label="OSPF+LDP" />
      <NetNode label="P" role="p" />
      <LinkArrow label="OSPF+LDP" />
      <NetNode label="PE2" role="pe" />
      <LinkArrow label="CUST" />
      <NetNode label="CE2" role="ce" />
    </div>
  );
}
