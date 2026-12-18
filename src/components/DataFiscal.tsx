// Formulario 960/D «Data Fiscal» de ARCA: el QR va en la página principal de los sitios que venden.
// El código lo da ARCA a Santiago con su clave fiscal (Servicio «Presentación de DDJJ y Pagos» → F.960/D). Se pega en la
// variable DATA_FISCAL_QR de Vercel (la dirección completa que da ARCA, https://qr.afip.gob.ar/?qr=…). Sin la variable
// no se muestra nada: nunca un QR inventado.
export function DataFiscal() {
  const url = process.env.DATA_FISCAL_QR?.trim();
  if (!url || !/^https?:\/\/qr\.(afip|arca)\.gob\.ar\/\?qr=[\w-]+$/i.test(url)) return null;
  return (
    <a href={url} target="_F960AFIPInfo" rel="noopener" className="inline-flex">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="https://www.afip.gob.ar/images/f960/DATAWEB.jpg" alt="Data Fiscal de ARCA" width={50} height={68} loading="lazy" />
    </a>
  );
}
