const VSR_IMAGE_PROFILES = {
  hero:   { ratio: 16/9, minW: 800, maxW: 1600, label: "Portada Panorámica (16:9)" },
  card:   { ratio: 4/3,  minW: 500, maxW: 1200, label: "Tarjeta Catálogo (4:3)" },
  avatar: { ratio: 1/1,  minW: 300, maxW: 800,  label: "Perfil Circular (1:1)" }
};

function procesarConGobiernoVisual(file, profileKey = "card") {
  const prof = VSR_IMAGE_PROFILES[profileKey] || VSR_IMAGE_PROFILES.card;
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const avisoCalidad = img.width < prof.minW
          ? `Pauta: Foto de ${img.width}px (mínimo recomendado ${prof.minW}px). Ajustada al encuadre.`
          : `✓ Encuadre óptimo (${prof.label})`;
        let srcW = img.width, srcH = img.height, srcX = 0, srcY = 0;
        if ((srcW / srcH) > prof.ratio) {
          srcW = Math.round(srcH * prof.ratio);
          srcX = Math.round((img.width - srcW) / 2);
        } else {
          srcH = Math.round(srcW / prof.ratio);
          srcY = Math.round((img.height - srcH) / 2);
        }
        const outW = Math.min(srcW, prof.maxW);
        const outH = Math.round(outW / prof.ratio);
        const canvas = document.createElement("canvas");
        canvas.width = outW; canvas.height = outH;
        canvas.getContext("2d").drawImage(img, srcX, srcY, srcW, srcH, 0, 0, outW, outH);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        resolve({ base64: dataUrl.split(",")[1], previewUrl: dataUrl, aviso: avisoCalidad });
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
