export function ForwardingCompare() {
  return (
    <div className="compare-grid">
      <article>
        <h3>IP hop-by-hop</h3>
        <p>Cada router consulta la dirección de destino y elige el prefijo más específico.</p>
        <ul>
          <li>Simple en Internet público</li>
          <li>No distingue dos clientes con el mismo prefijo en una sola tabla</li>
        </ul>
      </article>
      <article>
        <h3>Circuitos virtuales</h3>
        <p>X.25, Frame Relay y ATM conmutan por identificadores locales (LCN, DLCI, VPI/VCI).</p>
        <ul>
          <li>Estado por circuito</li>
          <li>El cliente suele organizar su enrutamiento sobre esos circuitos</li>
        </ul>
      </article>
      <article>
        <h3>MPLS</h3>
        <p>Clasificación en el borde; el núcleo reenvía por etiqueta de significado local.</p>
        <ul>
          <li>Habilita VPN, TE y operación SP</li>
          <li>No implica cifrado por sí mismo</li>
        </ul>
      </article>
    </div>
  );
}
