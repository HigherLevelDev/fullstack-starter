import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { FileUploadController } from './controllers/file-upload.controller';
import { FileUploadService } from './services/file-upload.service';
import { FileRepository } from './repositories/file.repository';
import { fileUploadConfig } from '../../config/file-upload.config';

@Module({
  imports: [
    ConfigModule.forFeature(fileUploadConfig),
    MulterModule.register({
      storage: memoryStorage(),
    }),
  ],
  controllers: [FileUploadController],
  providers: [FileUploadService, FileRepository],
  exports: [FileUploadService],
})
export class FileUploadModule {}
