import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { EXAMPLE_IMAGES } from '../../../docs/examples';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class UpdateProductDto {
  @ApiPropertyOptional({ type: String, minLength: 1, maxLength: 255, example: 'Updated Wireless Headphones' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  title;

  @ApiPropertyOptional({ type: String, minLength: 1, example: 'Обновлённое описание товара.' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  description;

  @ApiPropertyOptional({ type: Number, minimum: 0, multipleOf: 0.01, example: 279.99 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price;

  @ApiPropertyOptional({ type: Number, minimum: 0, maximum: 5, example: 4.6 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  rating;

  @ApiPropertyOptional({ type: 'array', items: { type: 'string', format: 'uri' }, minItems: 3, example: EXAMPLE_IMAGES })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(3)
  @IsUrl({}, { each: true })
  images;

  @ApiPropertyOptional({ type: 'integer', minimum: 0, example: 15 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stockQuantity;
}
