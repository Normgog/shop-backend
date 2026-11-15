import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EXAMPLE_UUID } from '../../../docs/examples';
import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

export class AddCartItemDto {
  @ApiProperty({ type: String, format: 'uuid', example: EXAMPLE_UUID, description: 'Реальный UUID товара из GET /api/products.' })
  @IsUUID()
  productId;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: 1000, default: 1, example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  quantity = 1;
}
