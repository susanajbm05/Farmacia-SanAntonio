// Dirección pública de la foto de un producto (null si no tiene)
export function productImageUrl(p) {
  if (!p || !p.imageUpdatedAt) return null;
  return `/api/public/products/${p._id}/image?v=${new Date(p.imageUpdatedAt).getTime()}`;
}

// Reduce la foto en el navegador (lado mayor 640 px, JPG) para que pese poco
export function fileToResizedDataUrl(file, max = 640, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('El archivo seleccionado no es una imagen.'));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff'; // los PNG transparentes quedan con fondo blanco
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen.'));
    };
    img.src = url;
  });
}
