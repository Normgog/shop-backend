import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ type: String, format: 'email', maxLength: 255, example: 'customer@example.com' })
  @IsEmail()
  @MaxLength(255)
  email;

  @ApiProperty({ type: String, minLength: 1, maxLength: 72, writeOnly: true, example: 'ExamplePass123' })
  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password;
}
