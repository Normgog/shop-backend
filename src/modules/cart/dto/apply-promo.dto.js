import { IsString, MaxLength, MinLength } from 'class-validator';

export class ApplyPromoDto {
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  code;
}
