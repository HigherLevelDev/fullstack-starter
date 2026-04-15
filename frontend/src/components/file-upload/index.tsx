import React, { useState, useRef, useCallback } from 'react'
import { Upload, X, File, Image, FileText, FileSpreadsheet, AlertCircle } from 'lucide-react'
import { cn } from 'src/lib/utils'
import { Button } from 'src/components/ui/button'
import { Progress } from 'src/components/ui/progress'
import { FileUploadService, FileItem } from 'src/lib/file-upload.service'

interface FileUploadProps {
  onUploadComplete?: (file: FileItem) => void
  onUploadError?: (error: Error) => void
  maxFiles?: number
  maxFileSize?: number
  acceptedTypes?: string[]
}

const MAX_FILE_SIZE = 10 * 1024 * 1024
const ACCEPTED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]

const getFileIcon = (type: string) => {
  if (type.startsWith('image/')) return Image
  if (type === 'application/pdf') return FileText
  if (type.includes('excel') || type.includes('spreadsheet')) return FileSpreadsheet
  return File
}

interface UploadingFile {
  id: string
  file: File
  progress: number
  status: 'uploading' | 'success' | 'error'
  error?: string
}

export function FileUpload({
  onUploadComplete,
  onUploadError,
  maxFiles = 10,
  maxFileSize = MAX_FILE_SIZE,
  acceptedTypes = ACCEPTED_TYPES,
}: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  const validateFile = (file: File): { valid: boolean; error?: string } => {
    if (file.size > maxFileSize) {
      return {
        valid: false,
        error: `File too large. Maximum size: ${FileUploadService.formatFileSize(maxFileSize)}`,
      }
    }

    if (!acceptedTypes.includes(file.type) && file.type !== '') {
      return {
        valid: false,
        error: `File type not allowed. Allowed types: images, PDF, text, Word, Excel`,
      }
    }

    return { valid: true }
  }

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const fileArray = Array.from(files)
      const remainingSlots = maxFiles - uploadingFiles.filter(f => f.status === 'uploading').length

      if (fileArray.length > remainingSlots) {
        onUploadError?.(new Error(`Maximum ${maxFiles} files can be uploaded at once`))
        return
      }

      const newUploadingFiles: UploadingFile[] = fileArray.map((file) => {
        const validation = validateFile(file)
        return {
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          file,
          progress: 0,
          status: validation.valid ? 'uploading' : 'error',
          error: validation.error,
        }
      })

      setUploadingFiles((prev) => [...prev, ...newUploadingFiles])

      for (const uploadingFile of newUploadingFiles) {
        if (uploadingFile.status === 'error') continue

        try {
          const result = await FileUploadService.uploadFile(uploadingFile.file, (progress) => {
            setUploadingFiles((prev) =>
              prev.map((f) =>
                f.id === uploadingFile.id ? { ...f, progress } : f
              )
            )
          })

          setUploadingFiles((prev) =>
            prev.map((f) =>
              f.id === uploadingFile.id ? { ...f, status: 'success', progress: 100 } : f
            )
          )

          onUploadComplete?.(result)
        } catch (error) {
          setUploadingFiles((prev) =>
            prev.map((f) =>
              f.id === uploadingFile.id
                ? { ...f, status: 'error', error: (error as Error).message }
                : f
            )
          )
          onUploadError?.(error as Error)
        }
      }

      setTimeout(() => {
        setUploadingFiles((prev) => prev.filter((f) => f.status === 'uploading'))
      }, 3000)
    },
    [maxFiles, uploadingFiles, onUploadComplete, onUploadError]
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      if (e.dataTransfer.files) {
        handleFiles(e.dataTransfer.files)
      }
    },
    [handleFiles]
  )

  const handleClick = () => {
    fileInputRef.current?.click()
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files)
    }
  }

  const removeFile = (id: string) => {
    setUploadingFiles((prev) => prev.filter((f) => f.id !== id))
  }

  const acceptString = acceptedTypes.join(',')

  return (
    <div className="w-full space-y-4">
      <div
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'relative flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 transition-colors',
          isDragging
            ? 'border-primary bg-primary/5'
            : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50'
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={acceptString}
          onChange={handleInputChange}
          className="hidden"
        />
        <Upload className="mb-4 h-12 w-12 text-muted-foreground" />
        <div className="text-center">
          <p className="text-lg font-medium">Drag and drop files here, or click to select</p>
          <p className="text-sm text-muted-foreground">
            Max file size: {FileUploadService.formatFileSize(maxFileSize)}
          </p>
        </div>
      </div>

      {uploadingFiles.length > 0 && (
        <div className="space-y-2">
          {uploadingFiles.map((uploadingFile) => {
            const Icon = getFileIcon(uploadingFile.file.type)
            return (
              <div
                key={uploadingFile.id}
                className="flex items-center gap-3 rounded-lg border p-3"
              >
                <Icon className="h-8 w-8 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <p className="truncate font-medium">{uploadingFile.file.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {FileUploadService.formatFileSize(uploadingFile.file.size)}
                  </p>
                  {uploadingFile.status === 'uploading' && (
                    <Progress value={uploadingFile.progress} className="mt-2 h-2" />
                  )}
                  {uploadingFile.status === 'error' && (
                    <div className="flex items-center gap-1 text-destructive">
                      <AlertCircle className="h-4 w-4" />
                      <span className="text-sm">{uploadingFile.error}</span>
                    </div>
                  )}
                  {uploadingFile.status === 'success' && (
                    <p className="text-sm text-green-600">Upload successful</p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeFile(uploadingFile.id)}
                  className="h-8 w-8"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
