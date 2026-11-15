import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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

export class CreateProductDto {
  @ApiProperty({ type: String, minLength: 1, maxLength: 255, example: 'Demo Wireless Headphones' })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  title;

  @ApiProperty({ type: String, minLength: 1, example: 'Беспроводные наушники с шумоподавлением.' })
  @IsString()
  @MinLength(1)
  description;

  @ApiProperty({ type: Number, minimum: 0, multipleOf: 0.01, example: 299.99 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price;

  @ApiPropertyOptional({ type: Number, minimum: 0, maximum: 5, default: 0, example: 4.5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  rating;

  @ApiProperty({ type: 'array', items: { type: 'string', format: 'uri' }, minItems: 3, example: EXAMPLE_IMAGES })
  @IsArray()
  @ArrayMinSize(3)
  @IsUrl({}, { each: true })
  images;

  @ApiPropertyOptional({ type: 'integer', minimum: 0, default: 0, example: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stockQuantity;
}
