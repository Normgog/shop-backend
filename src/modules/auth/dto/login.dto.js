import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail()
  @MaxLength(255)
  email;

  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password;
}
