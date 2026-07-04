import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { RolesModule } from './modules/roles/roles.module';
import { IncidentsModule } from './modules/incidents/incidents.module';
import { ReportsModule } from './modules/reports/reports.module';
import { AlertsModule } from './modules/alerts/alerts.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { BlogModule } from './modules/blog/blog.module';
import { SourcesModule } from './modules/sources/sources.module';
import { CollectionModule } from './modules/collection/collection.module';
import { AiModule } from './modules/ai/ai.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { FilesModule } from './modules/files/files.module';
import { SearchModule } from './modules/search/search.module';
import { HealthModule } from './modules/health/health.module';
import { MonitoringModule } from './modules/monitoring/monitoring.module';
import { AuditModule } from './modules/audit/audit.module';
import { SettingsModule } from './modules/settings/settings.module';
import { DatabaseModule } from './common/database/database.module';
import { CacheModule } from './common/cache/cache.module';
import { QueueModule } from './common/queue/queue.module';
import { RealtimeModule } from './common/realtime/realtime.module';
import { WinstonModule } from './common/logger/winston.module';
import { TracingModule } from './common/tracing/tracing.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.local', '../.env', '../../.env'],
    }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    TracingModule,
    DatabaseModule,
    CacheModule,
    QueueModule,
    RealtimeModule,
    WinstonModule,
    AuthModule,
    UsersModule,
    RolesModule,
    IncidentsModule,
    ReportsModule,
    AlertsModule,
    DashboardModule,
    AnalyticsModule,
    BlogModule,
    SourcesModule,
    CollectionModule,
    AiModule,
    NotificationsModule,
    FilesModule,
    SearchModule,
    HealthModule,
    MonitoringModule,
    AuditModule,
    SettingsModule,
  ],
})
export class AppModule {}
