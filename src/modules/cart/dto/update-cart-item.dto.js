import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';

export class UpdateCartItemDto {
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 1000, example: 3 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  quantity;
}
