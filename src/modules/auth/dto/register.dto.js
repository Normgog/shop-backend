import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ type: String, format: 'email', maxLength: 255, example: 'customer@example.com' })
  @IsEmail()
  @MaxLength(255)
  email;

  @ApiProperty({ type: String, minLength: 8, maxLength: 72, writeOnly: true, example: 'ExamplePass123' })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password;

  @IsOptional()
  @ApiPropertyOptional({ type: String, maxLength: 100, example: 'Иван' })
  @IsString()
  @MaxLength(100)
  firstName;

  @IsOptional()
  @ApiPropertyOptional({ type: String, maxLength: 100, example: 'Иванов' })
  @IsString()
  @MaxLength(100)
  lastName;

  @IsOptional()
  @ApiPropertyOptional({ type: String, maxLength: 30, example: '+375291234567' })
  @IsString()
  @MaxLength(30)
  phone;
}
