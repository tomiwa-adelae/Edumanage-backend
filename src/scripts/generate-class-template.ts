import fs from 'fs';
import path from 'path';
import ExcelJS from 'exceljs';
import { getDMMF } from '@prisma/internals';

// Paths
const SCHEMA_PATH = path.join(process.cwd(), 'prisma/schema.prisma');
const OUTPUT_DIR = path.join(process.cwd(), 'public/templates');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'class-import-template.xlsx');

// Fields we don’t want in the Excel
const EXCLUDED_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'schoolId',
  'teacherId',
  'ownerId',
  'students',
  'subjects',
];

// 🧩 Generate the Class import template
export async function generateClassTemplate() {
  console.log('🔍 Reading Prisma schema...');
  const schema = fs.readFileSync(SCHEMA_PATH, 'utf-8');
  const dmmf = await getDMMF({ datamodel: schema });

  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const workbook = new ExcelJS.Workbook();
  const classModel = dmmf.datamodel.models.find((m) => m.name === 'Class');

  if (!classModel) throw new Error('Class model not found in schema!');

  const sheet = workbook.addWorksheet('Class Template');

  // Extract valid fields from Prisma
  const fields = classModel.fields.filter(
    (f) => !EXCLUDED_FIELDS.includes(f.name) && f.kind !== 'object',
  );

  // Add the real Class fields as columns
  const columns = fields.map((f) => ({
    header: f.name,
    key: f.name,
    width: 20,
  }));

  // Add manual teacherEmail column
  columns.push({
    header: 'teacherEmail',
    key: 'teacherEmail',
    width: 25,
  });

  sheet.columns = columns;

  // Example row with placeholder values
  const exampleRow = fields.map((f) => {
    if (f.isRequired && !f.hasDefaultValue) {
      if (f.type === 'String') return `Sample_${f.name}`;
      if (f.type === 'Int') return 1;
      if (f.type === 'DateTime') return new Date().toISOString().split('T')[0];
    }
    return '';
  });

  // Add example for teacherEmail
  exampleRow.push('teacher@example.com');

  sheet.addRow(exampleRow);

  // Highlight required fields
  sheet.getRow(1).eachCell((cell, colNumber) => {
    const field = columns[colNumber - 1];
    if (
      field.key === 'teacherEmail' ||
      (fields.find((f) => f.name === field.key)?.isRequired &&
        !fields.find((f) => f.name === field.key)?.hasDefaultValue)
    ) {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF9E79F' }, // light yellow
      };
    }
  });

  await workbook.xlsx.writeFile(OUTPUT_FILE);
  console.log(`✅ Class import template generated: ${OUTPUT_FILE}`);
}

// Run when executed directly
generateClassTemplate().catch((err) => {
  console.error('❌ Error generating class template:', err);
});
