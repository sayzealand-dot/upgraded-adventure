import { Module, MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { RouterModule } from './routes/router.module';
import { AuthMiddleware } from './middleware/auth.middleware';
import { RateLimitMiddleware } from './middleware/rate-limit.middleware';
import { AuditMiddleware } from './middleware/audit.middleware';

@Module({
  imports: [RouterModule],
})
export class GatewayModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(RateLimitMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL })
      .apply(AuditMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL })
      .apply(AuthMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL });
  }
}
