import {DeleteObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client} from '@aws-sdk/client-s3';
import {Injectable, Logger, OnModuleDestroy} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {randomUUID} from 'crypto';
import {extname} from 'path';

import {ENV_KEYS_CONFIG} from '~/configs/env';

import {UploadFileResponseDto} from './s3.dto';

export type S3Zone = 'PUBLIC' | 'PRIVATE';

@Injectable()
export class S3Service implements OnModuleDestroy {
    private readonly s3: S3Client;
    private readonly publicBucket: string = 'minicrm-public';
    private readonly logger: Logger;

    constructor(private readonly config: ConfigService) {
        this.s3 = new S3Client({
            region: this.config.getOrThrow<string>(ENV_KEYS_CONFIG.S3_REGION, 'us-east-1'),
            endpoint: this.config.getOrThrow<string>(ENV_KEYS_CONFIG.S3_ENDPOINT),
            forcePathStyle: true,
            credentials: {
                accessKeyId: this.config.getOrThrow<string>(ENV_KEYS_CONFIG.S3_ACCESS_KEY),
                secretAccessKey: this.config.getOrThrow<string>(ENV_KEYS_CONFIG.S3_SECRET_KEY),
            },
        });
    }

    onModuleDestroy() {
        this.s3.destroy();
    }

    async uploadToPublic(file: Express.Multer.File, folder?: string): Promise<UploadFileResponseDto> {
        const ext = extname(file.originalname).toLowerCase();
        const fileId = `${randomUUID()}`;
        const key = `${fileId}${ext}`;

        await this.s3.send(
            new PutObjectCommand({
                Bucket: this.publicBucket,
                Key: folder ? `${folder}/${key}` : key,
                Body: file.buffer,
                ContentType: file.mimetype,
                CacheControl: 'public, max-age=31536000, immutable',
            }),
        );

        return {
            zone: 'PUBLIC',
            fileId,
            fileLink: folder ? `/${this.publicBucket}/${folder}/${key}` : `/${this.publicBucket}/${key}`,
        };
    }

    async deletePublicByFileId(fileId: string, folder?: string): Promise<void> {
        const prefix = folder ? `${folder}/${fileId}` : fileId;

        const listResult = await this.s3.send(
            new ListObjectsV2Command({
                Bucket: this.publicBucket,
                Prefix: prefix,
                MaxKeys: 1,
            }),
        );

        const targetKey = listResult.Contents?.[0]?.Key;

        if (!targetKey) return;

        try {
            await this.s3.send(
                new DeleteObjectCommand({
                    Bucket: this.publicBucket,
                    Key: targetKey,
                }),
            );
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            this.logger.warn(`Не удалось удалить файл из S3 (${targetKey}): ${message}`);
        }
    }

    async deletePublicByFileLink(fileLink: string): Promise<void> {
        const prefix = `/${this.publicBucket}/`;
        const idx = fileLink.indexOf(prefix);

        if (idx === -1) return;

        const fullKey = fileLink.slice(idx + prefix.length).split('?')[0];

        if (!fullKey) return;

        try {
            await this.s3.send(
                new DeleteObjectCommand({
                    Bucket: this.publicBucket,
                    Key: fullKey,
                }),
            );
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            this.logger.warn(`Не удалось удалить файл из S3 (${fullKey}): ${message}`);
        }
    }
}
