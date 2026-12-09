export interface ImagemComprimida {
  blob: Blob;
  dataUrl: string;
  tamanhoKB: number;
}

/**
 * Redimensiona e comprime uma foto tirada em campo usando HTML5 Canvas.
 * Usado tanto para otimizar o upload no Firebase Storage quanto para gerar
 * um Base64 ultracompacto no fallback (sempre muito abaixo do limite de 1MB do Firestore).
 */
export async function comprimirImagemArquivo(
  file: File,
  opcoes: { maxDimensao?: number; qualidade?: number; maxBase64KB?: number } = {}
): Promise<ImagemComprimida> {
  const maxDimensao = opcoes.maxDimensao ?? 1080;
  let qualidade = opcoes.qualidade ?? 0.78;
  const maxBase64KB = opcoes.maxBase64KB ?? 140;

  const img = await carregarImagemDoArquivo(file);

  let width = img.width;
  let height = img.height;

  if (width > maxDimensao || height > maxDimensao) {
    if (width >= height) {
      height = Math.round((height * maxDimensao) / width);
      width = maxDimensao;
    } else {
      width = Math.round((width * maxDimensao) / height);
      height = maxDimensao;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível inicializar o processador de imagem do navegador.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  let dataUrl = canvas.toDataURL('image/jpeg', qualidade);

  // Reduz qualidade iterativamente se necessario respeitar teto estrito (ex: fallback Firestore)
  while (Math.ceil((dataUrl.length * 3) / 4 / 1024) > maxBase64KB && qualidade > 0.35) {
    qualidade = Number((qualidade - 0.1).toFixed(2));
    dataUrl = canvas.toDataURL('image/jpeg', qualidade);
  }

  // Se ainda exceder (foto extremamente detalhada), reduz resolucao para 640px
  if (Math.ceil((dataUrl.length * 3) / 4 / 1024) > maxBase64KB && Math.max(width, height) > 640) {
    const fator = 640 / Math.max(width, height);
    canvas.width = Math.max(1, Math.round(width * fator));
    canvas.height = Math.max(1, Math.round(height * fator));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    dataUrl = canvas.toDataURL('image/jpeg', 0.55);
  }

  const blob = dataUrlParaBlob(dataUrl);
  const tamanhoKB = Math.max(1, Math.round(blob.size / 1024));

  return { blob, dataUrl, tamanhoKB };
}

function carregarImagemDoArquivo(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo de imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('O arquivo selecionado não é uma imagem válida.'));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function dataUrlParaBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}
