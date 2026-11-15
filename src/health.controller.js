import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ref } from './docs/schemas';

@Controller('health')
@ApiTags('Служебные')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Проверить доступность API' })
  @ApiOkResponse({ schema: ref('Health') })
  check() {
    return { status: 'ok' };
  }
}
