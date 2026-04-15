import { env } from './env'
import { AuthService } from './auth.service'

export interface FileItem {
  id: string
  userId: string
  originalName: string
  fileName: string
  fileSize: number
  mimeType: string
  createdAt: string
  updatedAt: string
}

export class FileUploadService {
  private static getHeaders(): Record<string, string> {
    const token = AuthService.getToken()
    const headers: Record<string, string> = {}
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    return headers
  }

  static async uploadFile(file: File, onProgress?: (progress: number) => void): Promise<FileItem> {
    const formData = new FormData()
    formData.append('file', file)

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()

      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable && onProgress) {
          const progress = Math.round((event.loaded / event.total) * 100)
          onProgress(progress)
        }
      })

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const response = JSON.parse(xhr.responseText)
            resolve(response)
          } catch (error) {
            reject(new Error('Failed to parse response'))
          }
        } else {
          try {
            const errorResponse = JSON.parse(xhr.responseText)
            reject(new Error(errorResponse.message || 'Upload failed'))
          } catch {
            reject(new Error(`Upload failed with status: ${xhr.status}`))
          }
        }
      })

      xhr.addEventListener('error', () => {
        reject(new Error('Network error'))
      })

      xhr.addEventListener('abort', () => {
        reject(new Error('Upload aborted'))
      })

      xhr.open('POST', `${env.VITE_API_URL}/api/files/upload`)

      const token = AuthService.getToken()
      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`)
      }

      xhr.send(formData)
    })
  }

  static async getFiles(): Promise<FileItem[]> {
    const response = await fetch(`${env.VITE_API_URL}/api/files`, {
      headers: this.getHeaders(),
    })

    if (!response.ok) {
      throw new Error('Failed to fetch files')
    }

    return response.json()
  }

  static async downloadFile(fileId: string, fileName: string): Promise<void> {
    const response = await fetch(`${env.VITE_API_URL}/api/files/${fileId}`, {
      headers: this.getHeaders(),
    })

    if (!response.ok) {
      throw new Error('Failed to download file')
    }

    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  static async deleteFile(fileId: string): Promise<void> {
    const response = await fetch(`${env.VITE_API_URL}/api/files/${fileId}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    })

    if (!response.ok) {
      throw new Error('Failed to delete file')
    }
  }

  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes'

    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  static getFileIcon(mimeType: string): string {
    if (mimeType.startsWith('image/')) {
      return 'image'
    }
    if (mimeType === 'application/pdf') {
      return 'pdf'
    }
    if (mimeType.includes('word') || mimeType.includes('document')) {
      return 'document'
    }
    if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) {
      return 'spreadsheet'
    }
    if (mimeType === 'text/plain') {
      return 'text'
    }
    return 'file'
  }
}
