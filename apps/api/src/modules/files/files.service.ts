import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service';
import * as Minio from 'minio';
import { v4 as uuid } from 'uuid';

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);
  private minioClient: Minio.Client;

  constructor(private prisma: PrismaService) {
    this.minioClient = new Minio.Client({
      endPoint: process.env.MINIO_ENDPOINT || 'localhost',
      port: parseInt(process.env.MINIO_PORT || '9000', 10),
      useSSL: process.env.MINIO_USE_SSL === 'true',
      accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
      secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin',
    });
  }

  async uploadFile(
    file: any,
    userId: string,
    metadata?: { incidentId?: string; reportId?: string; isPublic?: boolean; extra?: Record<string, any> },
  ) {
    const bucket = process.env.MINIO_BUCKET || 'safetrack';
    const key = `${uuid()}-${file.originalname}`;

    const bucketExists = await this.minioClient.bucketExists(bucket);
    if (!bucketExists) {
      await this.minioClient.makeBucket(bucket);
    }

    await this.minioClient.putObject(bucket, key, file.buffer, file.size, {
      'Content-Type': file.mimetype,
    });

    const url = `${process.env.MINIO_PUBLIC_URL || `http://localhost:9000`}/${bucket}/${key}`;

    const fileRecord = await this.prisma.file.create({
      data: {
        filename: key,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        url,
        bucket,
        key,
        incidentId: metadata?.incidentId ?? null,
        reportId: metadata?.reportId ?? null,
        uploadedById: userId,
        isPublic: metadata?.isPublic ?? false,
        metadata: metadata?.extra ?? undefined,
      },
    });

    return fileRecord;
  }

  async getFile(id: string) {
    const file = await this.prisma.file.findFirst({
      where: { id, deletedAt: null },
      include: {
        uploadedBy: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    if (!file) {
      throw new NotFoundException('File not found');
    }

    return file;
  }

  async getFilesByIncident(incidentId: string) {
    return this.prisma.file.findMany({
      where: { incidentId, deletedAt: null },
      include: {
        uploadedBy: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteFile(id: string, userId: string) {
    const file = await this.prisma.file.findFirst({
      where: { id, deletedAt: null },
    });

    if (!file) {
      throw new NotFoundException('File not found');
    }

    await this.prisma.file.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
