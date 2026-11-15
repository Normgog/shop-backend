import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { responseSchemas } from '../docs/schemas';

export function setupSwagger(app) {
  const config = new DocumentBuilder()
    .setTitle('Shop Backend API')
    .setDescription(
      'REST API интернет-магазина. Каталог доступен без входа. ' +
      'Для защищённых запросов выполните POST /api/auth/login или register, ' +
      'скопируйте access_token и вставьте его в Authorize без слова Bearer. ' +
      'Изменять товары может только admin; корзина принадлежит текущему пользователю.',
    )
    .setVersion('0.1.0')
    .addServer('/')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'jwt')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  document.components.schemas = { ...document.components.schemas, ...responseSchemas };

  SwaggerModule.setup('api/docs', app, document, {
    jsonDocumentUrl: 'api/docs-json',
    raw: ['json'],
    customSiteTitle: 'Shop Backend — API',
    swaggerOptions: {
      persistAuthorization: false,
      displayRequestDuration: true,
      defaultModelsExpandDepth: 0,
      validatorUrl: null,
    },
  });
  return document;
}
