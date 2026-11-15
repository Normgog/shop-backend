import { IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ApplyPromoDto {
  @ApiProperty({ type: String, minLength: 1, maxLength: 50, example: 'SAVE10' })
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  code;
}
