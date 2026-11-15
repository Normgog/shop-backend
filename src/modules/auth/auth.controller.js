import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { validateDto } from '../../common/pipes/validate-dto.pipe';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { ApiBearerAuth, ApiBody, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrors } from '../../docs/decorators';
import { ref } from '../../docs/schemas';

@Controller('auth')
@ApiTags('Авторизация')
export class AuthController {
  constructor(@Inject(AuthService) authService) {
    this.authService = authService;
  }

  @Post('register')
  @ApiOperation({ summary: 'Зарегистрироваться', description: 'Создаёт пользователя с ролью customer и возвращает JWT. Используйте свободный email.' })
  @ApiBody({ type: RegisterDto, required: true })
  @ApiCreatedResponse({ schema: ref('AuthResponse') })
  @ApiErrors(400, 409)
  register(@Body(validateDto(RegisterDto)) dto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Войти и получить JWT' })
  @ApiBody({ type: LoginDto, required: true })
  @ApiOkResponse({ schema: ref('AuthResponse') })
  @ApiErrors(400, 401)
  login(@Body(validateDto(LoginDto)) dto) {
    return this.authService.login(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Посмотреть данные JWT', description: 'Возвращает содержимое токена: sub, email, role, iat и exp.' })
  @ApiOkResponse({ schema: ref('JwtClaims') })
  @ApiErrors(401)
  me(@CurrentUser() user) {
    return user;
  }
}
