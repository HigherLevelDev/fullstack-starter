import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  UseInterceptors,
  UploadedFile,
  Request,
  Res,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { FileUploadService } from '../services/file-upload.service';
import { FileResponseDto } from '../dto/file-response.dto';

const DEFAULT_USER_ID = 'anonymous-user-id';

@Controller('api/files')
export class FileUploadController {
  constructor(
    private readonly fileUploadService: FileUploadService,
    private readonly configService: ConfigService,
  ) {}

  private getUserId(req: any): string {
    const authEnabled = this.configService.get<boolean>('auth.enabled');
    const userId = req.user?.id;

    if (authEnabled && !userId) {
      throw new BadRequestException('User not authenticated');
    }

    return userId || DEFAULT_USER_ID;
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Request() req: any,
  ): Promise<FileResponseDto> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const userId = this.getUserId(req);

    return this.fileUploadService.uploadFile(
      userId,
      file.originalname,
      file.mimetype,
      file.buffer,
    );
  }

  @Get()
  async getFiles(@Request() req: any): Promise<FileResponseDto[]> {
    const userId = this.getUserId(req);
    return this.fileUploadService.getFilesByUser(userId);
  }

  @Get(':id')
  async downloadFile(
    @Param('id') id: string,
    @Request() req: any,
    @Res() res: Response,
  ): Promise<void> {
    const userId = this.getUserId(req);
    const { file, stream } = await this.fileUploadService.getFileById(id, userId);

    res.set({
      'Content-Type': file.mimeType,
      'Content-Disposition': `attachment; filename="${encodeURIComponent(file.originalName)}"`,
      'Content-Length': file.fileSize,
    });

    stream.pipe(res);
  }

  @Delete(':id')
  async deleteFile(
    @Param('id') id: string,
    @Request() req: any,
  ): Promise<{ message: string }> {
    const userId = this.getUserId(req);
    await this.fileUploadService.deleteFile(id, userId);
    return { message: 'File deleted successfully' };
  }
}
