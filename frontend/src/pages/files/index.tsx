import React, { useState } from 'react'
import { Helmet } from 'react-helmet'
import { useTranslation } from 'react-i18next'
import { Upload, FileText } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from 'src/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from 'src/components/ui/tabs'
import { FileUpload } from 'src/components/file-upload'
import { FileList } from 'src/components/file-list'
import { FileItem } from 'src/lib/file-upload.service'
import { useToast } from 'src/hooks/use-toast'

export default function FilesPage() {
  const { t } = useTranslation('translation')
  const { toast } = useToast()
  const [activeTab, setActiveTab] = useState('upload')
  const [refreshKey, setRefreshKey] = useState(0)

  const handleUploadComplete = (file: FileItem) => {
    toast({
      title: 'Upload successful',
      description: `${file.originalName} has been uploaded`,
    })
  }

  const handleUploadError = (error: Error) => {
    toast({
      title: 'Upload failed',
      description: error.message,
      variant: 'destructive',
    })
  }

  const handleFileDeleted = () => {
    setRefreshKey((prev) => prev + 1)
    toast({
      title: 'File deleted',
      description: 'The file has been deleted successfully',
    })
  }

  return (
    <>
      <Helmet>
        <title>{t('title')} - Files</title>
      </Helmet>
      <div className="container mx-auto py-8 px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">File Management</h1>
          <p className="text-muted-foreground">
            Upload, download, and manage your files securely
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="upload" className="flex items-center gap-2">
              <Upload className="h-4 w-4" />
              Upload Files
            </TabsTrigger>
            <TabsTrigger value="list" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              My Files
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Upload New Files</CardTitle>
              </CardHeader>
              <CardContent>
                <FileUpload
                  onUploadComplete={handleUploadComplete}
                  onUploadError={handleUploadError}
                  maxFiles={10}
                />
                <div className="mt-6 p-4 bg-muted/50 rounded-lg">
                  <h3 className="font-medium mb-2">Upload Guidelines</h3>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Maximum file size: 10MB per file</li>
                    <li>• Supported file types: Images (JPEG, PNG, GIF, WebP), PDF, Text, Word, Excel</li>
                    <li>• Maximum 10 files can be uploaded at once</li>
                    <li>• All uploads require user authentication</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="list" className="mt-6">
            <FileList key={refreshKey} onFileDeleted={handleFileDeleted} />
          </TabsContent>
        </Tabs>
      </div>
    </>
  )
}
