import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { validateDto } from '../../common/pipes/validate-dto.pipe';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateProductDto } from './dto/create-product.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';
import { ApiBearerAuth, ApiBody, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ApiErrors, ApiUuidParam } from '../../docs/decorators';
import { ref } from '../../docs/schemas';

@Controller('products')
@ApiTags('Каталог')
export class ProductsController {
  constructor(@Inject(ProductsService) productsService) {
    this.productsService = productsService;
  }

  @Get()
  @ApiOperation({ summary: 'Получить каталог', description: 'Поиск, фильтрация, сортировка и пагинация. Повторные запросы кешируются в Redis.' })
  @ApiQuery({ name: 'page', required: false, schema: { type: 'integer', minimum: 1, default: 1 } })
  @ApiQuery({ name: 'limit', required: false, schema: { type: 'integer', minimum: 1, maximum: 100, default: 12 } })
  @ApiQuery({ name: 'search', required: false, description: 'Подстрока в названии или описании без учёта регистра.', schema: { type: 'string', maxLength: 255 } })
  @ApiQuery({ name: 'min_price', required: false, schema: { type: 'number', minimum: 0 } })
  @ApiQuery({ name: 'max_price', required: false, schema: { type: 'number', minimum: 0 }, description: 'Не меньше min_price.' })
  @ApiQuery({ name: 'min_rating', required: false, schema: { type: 'number', minimum: 0, maximum: 5 } })
  @ApiQuery({ name: 'sort_by', required: false, schema: { type: 'string', enum: ['price', 'title'] }, description: 'Если не указан — сортировка по дате создания, новые сначала.' })
  @ApiQuery({ name: 'order', required: false, schema: { type: 'string', enum: ['asc', 'desc'] }, description: 'По умолчанию asc при sort_by, иначе desc.' })
  @ApiOkResponse({ schema: ref('ProductPage') })
  @ApiErrors(400)
  findAll(@Query(validateDto(QueryProductsDto)) query) {
    return this.productsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Получить товар по UUID' })
  @ApiUuidParam('UUID товара из каталога.')
  @ApiOkResponse({ schema: ref('Product') })
  @ApiErrors(400, 404)
  findOne(@Param('id', ParseUUIDPipe) id) {
    return this.productsService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Добавить товар (admin)' })
  @ApiBody({ type: CreateProductDto, required: true })
  @ApiCreatedResponse({ schema: ref('Product') })
  @ApiErrors(400, 401, 403)
  create(@Body(validateDto(CreateProductDto)) dto) {
    return this.productsService.create(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Изменить товар (admin)', description: 'Передавайте только изменяемые поля. Кеш каталога сбрасывается.' })
  @ApiUuidParam('UUID изменяемого товара.')
  @ApiBody({ type: UpdateProductDto, required: true })
  @ApiOkResponse({ schema: ref('Product') })
  @ApiErrors(400, 401, 403, 404)
  update(
    @Param('id', ParseUUIDPipe) id,
    @Body(validateDto(UpdateProductDto)) dto,
  ) {
    return this.productsService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Удалить товар (admin)', description: 'Товар удаляется из всех корзин. Кеш каталога сбрасывается.' })
  @ApiUuidParam('UUID удаляемого товара.')
  @ApiOkResponse({ schema: ref('DeletedProduct') })
  @ApiErrors(400, 401, 403, 404)
  remove(@Param('id', ParseUUIDPipe) id) {
    return this.productsService.remove(id);
  }
}
