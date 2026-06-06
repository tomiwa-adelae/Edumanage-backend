import { Type } from 'class-transformer';
import { ValidateNested, IsArray, ArrayMinSize } from 'class-validator';
import { CreateStaffDto } from './create-staff.dto';

export class CreateStaffBulkDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateStaffDto)
  @ArrayMinSize(1, { message: 'staff must contain at least 1 element' })
  staff: CreateStaffDto[];
}
