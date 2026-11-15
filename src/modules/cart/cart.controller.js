import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { validateDto } from '../../common/pipes/validate-dto.pipe';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CartService } from './cart.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { ApplyPromoDto } from './dto/apply-promo.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { ApiBearerAuth, ApiBody, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrors, ApiUuidParam } from '../../docs/decorators';
import { ref } from '../../docs/schemas';

@Controller('cart')
@UseGuards(JwtAuthGuard)
@ApiTags('Корзина')
@ApiBearerAuth('jwt')
@ApiErrors(401)
export class CartController {
  constructor(@Inject(CartService) cartService) {
    this.cartService = cartService;
  }

  @Get()
  @ApiOperation({ summary: 'Получить свою корзину', description: 'До первого добавления товара возвращает id: null и пустой список.' })
  @ApiOkResponse({ schema: ref('Cart') })
  getCart(@CurrentUser() user) {
    return this.cartService.getCart(user.sub);
  }

  @Post('items')
  @ApiOperation({ summary: 'Добавить товар в свою корзину', description: 'Повторное добавление увеличивает количество. Проверяется складской остаток.' })
  @ApiBody({ type: AddCartItemDto, required: true })
  @ApiCreatedResponse({ schema: ref('Cart') })
  @ApiErrors(400, 404)
  addItem(
    @CurrentUser() user,
    @Body(validateDto(AddCartItemDto)) dto,
  ) {
    return this.cartService.addItem(user.sub, dto);
  }

  @Patch('items/:id')
  @ApiOperation({ summary: 'Изменить количество в корзине' })
  @ApiUuidParam('UUID позиции корзины (items[].id), а не товара.')
  @ApiBody({ type: UpdateCartItemDto, required: true })
  @ApiOkResponse({ schema: ref('Cart') })
  @ApiErrors(400, 404)
  updateItem(
    @CurrentUser() user,
    @Param('id', ParseUUIDPipe) id,
    @Body(validateDto(UpdateCartItemDto)) dto,
  ) {
    return this.cartService.updateItem(user.sub, id, dto);
  }

  @Delete('items/:id')
  @ApiOperation({ summary: 'Удалить позицию из своей корзины' })
  @ApiUuidParam('UUID позиции корзины (items[].id), а не товара.')
  @ApiOkResponse({ schema: ref('Cart') })
  @ApiErrors(400, 404)
  removeItem(@CurrentUser() user, @Param('id', ParseUUIDPipe) id) {
    return this.cartService.removeItem(user.sub, id);
  }

  @Post('apply-promo')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Рассчитать скидку по промокоду', description: 'SAVE10 даёт скидку 10%. Регистр кода не важен. Промокод не сохраняется в корзине; итог вычисляется заново при каждом запросе.' })
  @ApiBody({ type: ApplyPromoDto, required: true })
  @ApiOkResponse({ schema: ref('PromoResponse') })
  @ApiErrors(400)
  applyPromo(
    @CurrentUser() user,
    @Body(validateDto(ApplyPromoDto)) dto,
  ) {
    return this.cartService.applyPromo(user.sub, dto.code);
  }
}
