import fs from 'fs';
import path from 'path';
import ExcelJS from 'exceljs';
import { getDMMF } from '@prisma/internals';

const SCHEMA_PATH = path.join(process.cwd(), 'prisma/schema.prisma');
const OUTPUT_DIR = path.join(process.cwd(), 'public/templates');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'staff-import-template.xlsx');

const EXCLUDED_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'refreshToken',
  'resetOTP',
  'resetOTPExpiry',
  'verificationCode',
  'schoolId',
  'userId',
  'ownerId',
  'teacherId',
  'subjectId',
  'classId',
  'password', // will be generated automatically
];

export async function generateStaffTemplate() {
  console.log('🔍 Reading Prisma schema...');
  const schema = fs.readFileSync(SCHEMA_PATH, 'utf-8');
  const dmmf = await getDMMF({ datamodel: schema });

  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const workbook = new ExcelJS.Workbook();
  const userModel = dmmf.datamodel.models.find((m) => m.name === 'User');

  if (!userModel) throw new Error('User model not found in schema!');

  const sheet = workbook.addWorksheet('Staff Template');

  // Extract fields for the User model
  const fields = userModel.fields.filter(
    (f) => !EXCLUDED_FIELDS.includes(f.name) && f.kind !== 'object',
  );

  // Add column headers
  sheet.columns = fields.map((f) => ({
    header: f.name,
    key: f.name,
    width: 20,
  }));

  // Add example row
  const exampleRow = fields.map((f) => {
    if (f.isRequired && !f.hasDefaultValue) return `sample_${f.name}`;
    return '';
  });
  sheet.addRow(exampleRow);

  // Highlight required fields in yellow
  sheet.getRow(1).eachCell((cell, colNumber) => {
    const field = fields[colNumber - 1];
    if (field.isRequired && !field.hasDefaultValue) {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF9E79F' }, // light yellow
      };
    }
  });

  await workbook.xlsx.writeFile(OUTPUT_FILE);
  console.log(`✅ Template generated: ${OUTPUT_FILE}`);
}

generateStaffTemplate().catch((err) => {
  console.error('❌ Error generating template:', err);
});
