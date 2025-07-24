import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import * as bodyParser from 'body-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Add this CORS configuration
  app.enableCors({
    origin: ['http://localhost:9889'], // Your frontend URL
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Use raw body parser for the webhook route
  app.use('/kyc/webhook', bodyParser.raw({ type: '*/*' }));

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
