import React, { useState, useEffect } from 'react'
import { Download, Trash2, File, Image, FileText, FileSpreadsheet, Loader2 } from 'lucide-react'
import { cn } from 'src/lib/utils'
import { Button } from 'src/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from 'src/components/ui/card'
import { FileUploadService, FileItem } from 'src/lib/file-upload.service'

interface FileListProps {
  onFileDeleted?: () => void
}

const getFileIcon = (type: string) => {
  if (type.startsWith('image/')) return Image
  if (type === 'application/pdf') return FileText
  if (type.includes('excel') || type.includes('spreadsheet')) return FileSpreadsheet
  return File
}

const formatDate = (dateString: string) => {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function FileList({ onFileDeleted }: FileListProps) {
  const [files, setFiles] = useState<FileItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const fetchFiles = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await FileUploadService.getFiles()
      setFiles(data)
    } catch (err) {
      setError('Failed to load files')
      console.error('Failed to fetch files:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFiles()
  }, [])

  const handleDownload = async (file: FileItem) => {
    try {
      await FileUploadService.downloadFile(file.id, file.originalName)
    } catch (err) {
      console.error('Failed to download file:', err)
      setError('Failed to download file')
    }
  }

  const handleDelete = async (file: FileItem) => {
    try {
      setDeletingId(file.id)
      await FileUploadService.deleteFile(file.id)
      setFiles((prev) => prev.filter((f) => f.id !== file.id))
      onFileDeleted?.()
    } catch (err) {
      console.error('Failed to delete file:', err)
      setError('Failed to delete file')
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-destructive">{error}</p>
          <Button variant="outline" className="mt-4" onClick={fetchFiles}>
            Retry
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (files.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <File className="mx-auto h-12 w-12 text-muted-foreground" />
          <p className="mt-4 text-muted-foreground">No files uploaded yet</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your Files ({files.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {files.map((file) => {
            const Icon = getFileIcon(file.mimeType)
            const isDeleting = deletingId === file.id
            return (
              <div
                key={file.id}
                className={cn(
                  'flex items-center gap-4 rounded-lg border p-4 transition-opacity',
                  isDeleting && 'opacity-50'
                )}
              >
                <Icon className="h-10 w-10 text-muted-foreground flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{file.originalName}</p>
                  <p className="text-sm text-muted-foreground">
                    {FileUploadService.formatFileSize(file.fileSize)} •{' '}
                    {formatDate(file.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDownload(file)}
                    disabled={isDeleting}
                    title="Download"
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(file)}
                    disabled={isDeleting}
                    className="text-destructive hover:text-destructive"
                    title="Delete"
                  >
                    {isDeleting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
