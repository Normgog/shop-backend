import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { EXAMPLE_IMAGES } from '../../../docs/examples';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNumber,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { IsCentAmount, MAX_PRODUCT_PRICE, MAX_STOCK_QUANTITY } from './product-validation';

export class UpdateProductDto {
  @ApiPropertyOptional({ type: String, minLength: 1, maxLength: 255, example: 'Updated Wireless Headphones' })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  title;

  @ApiPropertyOptional({ type: String, minLength: 1, example: 'Обновлённое описание товара.' })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MinLength(1)
  description;

  @ApiPropertyOptional({ type: Number, minimum: 0, maximum: MAX_PRODUCT_PRICE, multipleOf: 0.01, example: 279.99 })
  @ValidateIf((_, value) => value !== undefined)
  @Type(() => Number)
  @IsCentAmount()
  @Min(0)
  @Max(MAX_PRODUCT_PRICE)
  price;

  @ApiPropertyOptional({ type: Number, minimum: 0, maximum: 5, example: 4.6 })
  @ValidateIf((_, value) => value !== undefined)
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  rating;

  @ApiPropertyOptional({ type: 'array', items: { type: 'string', format: 'uri' }, minItems: 3, example: EXAMPLE_IMAGES })
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayMinSize(3)
  @IsUrl({}, { each: true })
  images;

  @ApiPropertyOptional({ type: 'integer', minimum: 0, maximum: MAX_STOCK_QUANTITY, example: 15 })
  @ValidateIf((_, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(MAX_STOCK_QUANTITY)
  stockQuantity;
}
