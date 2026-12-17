import { ref } from 'vue'
import { useMessage, type UploadCustomRequestOptions } from 'naive-ui'
import api from './api'
import { tr } from './i18n'

const preferenceKey = 'sudoblog-upload-webp'
export const convertUploadsToWebp = ref(localStorage.getItem(preferenceKey) === 'true')

export function setConvertUploadsToWebp(enabled: boolean) {
  convertUploadsToWebp.value = enabled
  localStorage.setItem(preferenceKey, String(enabled))
}

async function prepareImage(file: File) {
  if (!convertUploadsToWebp.value || !['image/jpeg', 'image/png'].includes(file.type)) return file
  if (file.type === 'image/png') {
    const png = new DataView(await file.arrayBuffer())
    for (let offset = 8; offset + 8 <= png.byteLength;) {
      const type = png.getUint32(offset + 4)
      if (type === 0x6163544c) return file // acTL marks an animated PNG.
      if (type === 0x49444154) break // acTL must precede the first IDAT.
      offset += 12 + png.getUint32(offset)
    }
  }

  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas unavailable')
    context.drawImage(bitmap, 0, 0)
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.88))
    if (blob?.type !== 'image/webp') throw new Error('WebP encoding unavailable')
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: blob.type })
  } finally {
    bitmap.close()
  }
}

export function useImageUpload() {
  const message = useMessage()

  async function uploadImage(file: File) {
    const body = new FormData()
    try {
      body.append('file', await prepareImage(file))
    } catch (error) {
      message.error(tr('Could not convert image to WebP. Try another image or turn off conversion.'))
      throw error
    }
    const { data } = await api.post<{ url: string }>('/upload', body)
    return data.url
  }

  function imageUploadRequest(onUploaded: (url: string) => void) {
    return async ({ file, onFinish, onError }: UploadCustomRequestOptions) => {
      try {
        if (!file.file) throw new Error('Missing upload file')
        onUploaded(await uploadImage(file.file))
        onFinish()
      } catch {
        onError()
      }
    }
  }

  return { uploadImage, imageUploadRequest }
}
