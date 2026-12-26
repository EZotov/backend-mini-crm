import {CallHandler, ExecutionContext, Injectable, NestInterceptor} from '@nestjs/common';
import {Reflector} from '@nestjs/core';
import {InjectRedis} from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import {finalize, Observable, of, shareReplay, tap} from 'rxjs';

export const CACHE_TTL_METADATA = 'cache_ttl_metadata';

@Injectable()
export class RedisCacheInterceptor implements NestInterceptor {
    private readonly inFlightRequests = new Map<string, Observable<unknown>>();

    constructor(
        @InjectRedis() private readonly redisService: Redis,
        private readonly reflector: Reflector,
    ) {}

    async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
        const request = context.switchToHttp().getRequest();
        const ttl = this.reflector.getAllAndOverride<number>(CACHE_TTL_METADATA, [
            context.getHandler(),
            context.getClass(),
        ]);

        if (request.method !== 'GET') {
            return next.handle();
        }

        const cacheKey = `cache:${request.url}`;

        try {
            const cachedData = await this.redisService.get(cacheKey);

            if (cachedData) {
                return of(JSON.parse(cachedData));
            }
        } catch (error) {
            console.error('Redis read error:', error);
        }

        // Если такой же запрос уже выполняется прямо сейчас - возвращаем его поток
        const existingRequest = this.inFlightRequests.get(cacheKey);

        if (existingRequest) {
            return existingRequest;
        }

        const request$ = next.handle().pipe(
            tap((responseBody) => {
                if (responseBody) {
                    this.redisService
                        .set(cacheKey, JSON.stringify(responseBody), 'EX', ttl)
                        .catch((error) => console.error('Redis write error:', error));
                }
            }),
            finalize(() => this.inFlightRequests.delete(cacheKey)),
            shareReplay({bufferSize: 1, refCount: false}),
        );

        this.inFlightRequests.set(cacheKey, request$);

        return request$;
    }
}
