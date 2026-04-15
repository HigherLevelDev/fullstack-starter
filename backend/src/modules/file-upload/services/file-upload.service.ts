import { Injectable, Logger, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { existsSync, mkdirSync, unlinkSync, createReadStream } from 'fs';
import { join } from 'path';
import { ulid } from 'ulid';
import { FileRepository } from '../repositories/file.repository';
import { File } from '../entities/file.entity';
import { FileResponseDto } from '../dto/file-response.dto';

@Injectable()
export class FileUploadService {
  private readonly logger = new Logger(FileUploadService.name);
  private readonly uploadDir: string;
  private readonly maxFileSize: number;
  private readonly allowedMimeTypes: string[];

  constructor(
    private readonly configService: ConfigService,
    private readonly fileRepository: FileRepository,
  ) {
    this.uploadDir = this.configService.get('fileUpload.uploadDir') || join(process.cwd(), 'uploads');
    this.maxFileSize = this.configService.get('fileUpload.maxFileSize') || 10 * 1024 * 1024;
    this.allowedMimeTypes = this.configService.get('fileUpload.allowedMimeTypes') || [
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
    ];

    if (!existsSync(this.uploadDir)) {
      mkdirSync(this.uploadDir, { recursive: true });
      this.logger.log(`Upload directory created: ${this.uploadDir}`);
    }
  }

  async uploadFile(
    userId: string,
    originalName: string,
    mimeType: string,
    buffer: Buffer,
  ): Promise<FileResponseDto> {
    this.validateFile(mimeType, buffer.length);

    const fileExtension = this.getFileExtension(originalName, mimeType);
    const fileName = `${ulid()}${fileExtension}`;
    const filePath = join(this.uploadDir, fileName);

    try {
      const fs = await import('fs');
      fs.writeFileSync(filePath, buffer);

      const file = await this.fileRepository.create({
        userId,
        originalName,
        fileName,
        filePath,
        fileSize: buffer.length,
        mimeType,
      });

      this.logger.log(`File uploaded: ${originalName} (${fileName}) by user ${userId}`);
      return this.mapToDto(file);
    } catch (error) {
      this.logger.error(`Failed to upload file: ${error.message}`, error.stack);
      if (existsSync(filePath)) {
        unlinkSync(filePath);
      }
      throw error;
    }
  }

  async getFilesByUser(userId: string): Promise<FileResponseDto[]> {
    const files = await this.fileRepository.findByUserId(userId);
    return files.map(this.mapToDto);
  }

  async getFileById(fileId: string, userId: string): Promise<{ file: File; stream: any }> {
    const file = await this.fileRepository.findById(fileId);

    if (!file) {
      throw new NotFoundException('File not found');
    }

    if (file.userId !== userId) {
      throw new ForbiddenException('You do not have permission to access this file');
    }

    if (!existsSync(file.filePath)) {
      throw new NotFoundException('File not found on disk');
    }

    const stream = createReadStream(file.filePath);
    return { file, stream };
  }

  async deleteFile(fileId: string, userId: string): Promise<void> {
    const file = await this.fileRepository.findById(fileId);

    if (!file) {
      throw new NotFoundException('File not found');
    }

    if (file.userId !== userId) {
      throw new ForbiddenException('You do not have permission to delete this file');
    }

    try {
      if (existsSync(file.filePath)) {
        unlinkSync(file.filePath);
      }
      await this.fileRepository.delete(fileId);
      this.logger.log(`File deleted: ${file.originalName} (${file.fileName}) by user ${userId}`);
    } catch (error) {
      this.logger.error(`Failed to delete file: ${error.message}`, error.stack);
      throw error;
    }
  }

  private validateFile(mimeType: string, fileSize: number): void {
    if (!this.allowedMimeTypes.includes(mimeType)) {
      throw new BadRequestException(
        `File type not allowed. Allowed types: ${this.allowedMimeTypes.join(', ')}`,
      );
    }

    if (fileSize > this.maxFileSize) {
      throw new BadRequestException(
        `File too large. Maximum size: ${this.maxFileSize / (1024 * 1024)}MB`,
      );
    }
  }

  private getFileExtension(originalName: string, mimeType: string): string {
    const extFromName = originalName.split('.').pop();
    if (extFromName && extFromName.length <= 5) {
      return `.${extFromName.toLowerCase()}`;
    }

    const mimeToExt: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/gif': '.gif',
      'image/webp': '.webp',
      'application/pdf': '.pdf',
      'text/plain': '.txt',
      'application/msword': '.doc',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
      'application/vnd.ms-excel': '.xls',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
    };

    return mimeToExt[mimeType] || '';
  }

  private mapToDto(file: File): FileResponseDto {
    return {
      id: file.id,
      userId: file.userId,
      originalName: file.originalName,
      fileName: file.fileName,
      fileSize: file.fileSize,
      mimeType: file.mimeType,
      createdAt: file.createdAt,
      updatedAt: file.updatedAt,
    };
  }
}
