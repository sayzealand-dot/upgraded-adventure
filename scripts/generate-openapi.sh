#!/bin/bash
set -e

cd "$(dirname "$0")/../apps/api"

echo "Generating OpenAPI spec..."
npx nest build
npx ts-node -e "
const { NestFactory } = require('@nestjs/core');
const { SwaggerModule, DocumentBuilder } = require('@nestjs/swagger');
const { AppModule } = require('./dist/app.module');
(async () => {
  const app = await NestFactory.create(AppModule);
  const config = new DocumentBuilder()
    .setTitle('SafeTrack API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const doc = SwaggerModule.createDocument(app, config);
  require('fs').writeFileSync('openapi.json', JSON.stringify(doc, null, 2));
  console.log('OpenAPI spec written to openapi.json');
  await app.close();
})();
"
