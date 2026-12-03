import {ApiProperty} from '@nestjs/swagger';
import {IsNotEmpty, IsString, IsUrl, IsUUID} from 'class-validator';

import type {S3Zone} from './s3.service';

export class UploadFileResponseDto {
    constructor(data: Partial<UploadFileResponseDto>) {
        Object.assign(this, data);
    }

    @IsString()
    @IsNotEmpty()
    @ApiProperty({type: 'string', enum: ['PUBLIC', 'PRIVATE']})
    zone: S3Zone;

    @IsUUID()
    @IsNotEmpty()
    @ApiProperty({type: 'string', format: 'uuid'})
    fileId: string;

    @IsUrl()
    @IsNotEmpty()
    @ApiProperty({type: 'string', format: 'uri'})
    fileLink: string;
}
