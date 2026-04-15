import { Injectable } from '@nestjs/common';
import { ulid } from 'ulid';
import { DatabaseService } from '../../database/database.service';
import { File } from '../entities/file.entity';

@Injectable()
export class FileRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  private get knex() {
    return this.databaseService.knex;
  }

  async create(fileData: Omit<File, 'id' | 'createdAt' | 'updatedAt'>): Promise<File> {
    const id = ulid();
    const now = new Date();
    
    const [createdFile] = await this.knex('files')
      .insert({
        id,
        user_id: fileData.userId,
        original_name: fileData.originalName,
        file_name: fileData.fileName,
        file_path: fileData.filePath,
        file_size: fileData.fileSize,
        mime_type: fileData.mimeType,
        created_at: now,
        updated_at: now,
      })
      .returning('*');

    return this.mapToEntity(createdFile);
  }

  async findById(id: string): Promise<File | null> {
    const file = await this.knex('files')
      .where('id', id)
      .first();

    return file ? this.mapToEntity(file) : null;
  }

  async findByUserId(userId: string): Promise<File[]> {
    const files = await this.knex('files')
      .where('user_id', userId)
      .orderBy('created_at', 'desc');

    return files.map(this.mapToEntity);
  }

  async delete(id: string): Promise<boolean> {
    const deletedCount = await this.knex('files')
      .where('id', id)
      .delete();

    return deletedCount > 0;
  }

  private mapToEntity(row: any): File {
    return {
      id: row.id,
      userId: row.user_id,
      originalName: row.original_name,
      fileName: row.file_name,
      filePath: row.file_path,
      fileSize: Number(row.file_size),
      mimeType: row.mime_type,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
