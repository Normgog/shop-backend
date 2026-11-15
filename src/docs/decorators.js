import { applyDecorators } from '@nestjs/common';
import { ApiParam, ApiResponse } from '@nestjs/swagger';
import { EXAMPLE_UUID } from './examples';
import { ref } from './schemas';

const errors = {
  400: 'Некорректные данные запроса или недопустимая операция.',
  401: 'JWT отсутствует, недействителен или истёк.',
  403: 'Недостаточно прав: требуется роль admin.',
  404: 'Запись не найдена или не принадлежит текущему пользователю.',
  409: 'Пользователь с таким email уже существует.',
};
const errorNames = { 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 409: 'Conflict' };

export function ApiErrors(...statuses) {
  return applyDecorators(...statuses.map((status) => ApiResponse({
    status,
    description: errors[status],
    content: {
      'application/json': {
        schema: ref('ApiError'),
        example: { statusCode: status, message: errors[status], error: errorNames[status] },
      },
    },
  })));
}

export function ApiUuidParam(description) {
  return ApiParam({
    name: 'id', required: true, description,
    schema: { type: 'string', format: 'uuid', example: EXAMPLE_UUID },
  });
}
