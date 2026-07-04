import { Module } from '@nestjs/common';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';
import { AuditModule } from '../audit/audit.module';
import { SearchModule } from '../search/search.module';

@Module({
  imports: [AuditModule, SearchModule],
  controllers: [AlertsController],
  providers: [AlertsService],
  exports: [AlertsService],
})
export class AlertsModule {}
