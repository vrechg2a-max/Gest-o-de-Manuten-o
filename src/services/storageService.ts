import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { comprimirImagemArquivo } from '../utils/imagem';
import { isFirebaseConfigured, storage } from './firebase';

export interface ResultadoUploadFoto {
  url: string;
  modo: 'storage' | 'base64';
  tamanhoKB: number;
  aviso?: string;
}

const TIMEOUT_STORAGE_MS = 12000;

function comTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error('Tempo limite excedido ao enviar para o Firebase Storage.'));
    }, ms);
    promise
      .then((res) => {
        window.clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        window.clearTimeout(timer);
        reject(err);
      });
  });
}

/**
 * Estrategia hibrida de armazenamento de fotos de conclusao:
 * 1. Tenta upload comprimido no Firebase Storage (prioritario).
 * 2. Se Storage nao estiver configurado, falhar por regras/CORS/plano ou estiver
 *    em modo local, recorre automaticamente a Base64 ultracompacto (<= 140KB).
 */
export async function salvarFotoConclusao(
  demandaId: string,
  file: File,
  modoLocal: boolean
): Promise<ResultadoUploadFoto> {
  // Compressao padrao equilibrada para Storage
  const comprimidaStorage = await comprimirImagemArquivo(file, {
    maxDimensao: 1200,
    qualidade: 0.78,
    maxBase64KB: 280,
  });

  if (!modoLocal && isFirebaseConfigured && storage) {
    try {
      const nomeSeguro = `${Date.now()}.jpg`;
      const storageRef = ref(storage, `fotos-conclusao/${demandaId}/${nomeSeguro}`);
      await comTimeout(
        uploadBytes(storageRef, comprimidaStorage.blob, {
          contentType: 'image/jpeg',
          cacheControl: 'public,max-age=31536000',
        }),
        TIMEOUT_STORAGE_MS
      );
      const downloadUrl = await comTimeout(getDownloadURL(storageRef), TIMEOUT_STORAGE_MS);
      return {
        url: downloadUrl,
        modo: 'storage',
        tamanhoKB: comprimidaStorage.tamanhoKB,
      };
    } catch (error) {
      console.warn(
        'Upload no Firebase Storage indisponível; aplicando fallback em imagem comprimida:',
        error
      );
      const compacta = await comprimirImagemArquivo(file, {
        maxDimensao: 800,
        qualidade: 0.65,
        maxBase64KB: 135,
      });
      return {
        url: compacta.dataUrl,
        modo: 'base64',
        tamanhoKB: compacta.tamanhoKB,
        aviso: 'Firebase Storage indisponível no momento; foto salva em formato comprimido.',
      };
    }
  }

  // Modo local ou Firebase sem Storage configurado
  const compacta = await comprimirImagemArquivo(file, {
    maxDimensao: 800,
    qualidade: 0.65,
    maxBase64KB: 135,
  });

  return {
    url: compacta.dataUrl,
    modo: 'base64',
    tamanhoKB: compacta.tamanhoKB,
  };
}
