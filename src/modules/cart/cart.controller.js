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

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(@Inject(CartService) cartService) {
    this.cartService = cartService;
  }

  @Get()
  getCart(@CurrentUser() user) {
    return this.cartService.getCart(user.sub);
  }

  @Post('items')
  addItem(
    @CurrentUser() user,
    @Body(validateDto(AddCartItemDto)) dto,
  ) {
    return this.cartService.addItem(user.sub, dto);
  }

  @Patch('items/:id')
  updateItem(
    @CurrentUser() user,
    @Param('id', ParseUUIDPipe) id,
    @Body(validateDto(UpdateCartItemDto)) dto,
  ) {
    return this.cartService.updateItem(user.sub, id, dto);
  }

  @Delete('items/:id')
  removeItem(@CurrentUser() user, @Param('id', ParseUUIDPipe) id) {
    return this.cartService.removeItem(user.sub, id);
  }

  @Post('apply-promo')
  @HttpCode(HttpStatus.OK)
  applyPromo(
    @CurrentUser() user,
    @Body(validateDto(ApplyPromoDto)) dto,
  ) {
    return this.cartService.applyPromo(user.sub, dto.code);
  }
}
