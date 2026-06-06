import fs from 'fs';
import path from 'path';
import ExcelJS from 'exceljs';
import { getDMMF } from '@prisma/internals';

const SCHEMA_PATH = path.join(process.cwd(), 'prisma/schema.prisma');
const OUTPUT_DIR = path.join(process.cwd(), 'public/templates');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'student-import-template.xlsx');

// Fields to exclude from the template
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
  'password', // auto-generated
  'username', // auto-generated
  'role', // always 'STUDENT'
  'emailVerified',
  'provider',
  'employeeID',
  'admin',
  'Student',
  'Teacher',
  'ownedSchool',
  'school',
  'Parent',
  'title',
  'department',
  'image',
  'joinedDate',
  'classes',
  'assignments',
  'user',
  'Class',
  'ParentStudentLink',
  'classId', // Will be replaced with classLevel and classSection
  'emergencyContactName',
  'emergencyPhoneNumber',
];

// Example data for different field types
const EXAMPLE_DATA: Record<string, string> = {
  // User model fields
  firstName: 'John',
  lastName: 'Doe',
  otherName: 'Michael',
  email: 'john.doe@example.com',
  phoneNumber: '08012345678',
  gender: 'Male',
  dob: '2010-05-15',
  address: '123 Main Street',
  city: 'Lagos',
  state: 'Lagos',
  country: 'Nigeria',
  emergencyContactName: 'Jane Doe',
  emergencyPhoneNumber: '08098765432',
  medicalConditions: 'None',

  // Student model fields
  candidateNumber: 'STU2024001',
  previousSchool: 'ABC Primary School',
  LGA: 'Ikeja',
  examScore: '85',
  parentFirstName: 'Jane',
  parentLastName: 'Doe',
  parentEmail: 'jane.doe@example.com',
  parentPhoneNumber: '08098765432',
  parentRelationship: 'Mother',

  // Custom class fields (not from schema)
  classLevel: 'JSS1',
  classSection: 'A',
};

export async function generateStudentTemplate() {
  try {
    console.log('🔍 Reading Prisma schema...');
    const schema = fs.readFileSync(SCHEMA_PATH, 'utf-8');
    const dmmf = await getDMMF({ datamodel: schema });

    if (!fs.existsSync(OUTPUT_DIR)) {
      fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    }

    // Get User and Student models
    const userModel = dmmf.datamodel.models.find((m) => m.name === 'User');
    const studentModel = dmmf.datamodel.models.find(
      (m) => m.name === 'Student',
    );

    if (!userModel || !studentModel) {
      throw new Error('User or Student model not found in schema!');
    }

    // Extract fields from User model
    const userFields = userModel.fields.filter(
      (f) => !EXCLUDED_FIELDS.includes(f.name) && f.kind !== 'object',
    );

    // Extract fields from Student model
    const studentFields = studentModel.fields.filter(
      (f) => !EXCLUDED_FIELDS.includes(f.name) && f.kind !== 'object',
    );

    // Combine and deduplicate fields
    const allFields = [...userFields, ...studentFields];

    // Add custom class fields (these replace classId)
    const customFields = [
      {
        name: 'classLevel',
        isRequired: true,
        kind: 'scalar',
        hasDefaultValue: false,
      },
      {
        name: 'classSection',
        isRequired: true,
        kind: 'scalar',
        hasDefaultValue: false,
      },
    ];

    const workbook = new ExcelJS.Workbook();

    // ============ MAIN SHEET: Student Template ============
    const mainSheet = workbook.addWorksheet('Student Template');

    // Create columns from schema fields + custom fields
    const templateFields = [...allFields, ...customFields];

    mainSheet.columns = templateFields.map((f) => ({
      header: f.name,
      key: f.name,
      width: 25,
    }));

    // Add example row based on schema and example data
    const exampleRow = templateFields.map((f) => {
      if (EXAMPLE_DATA[f.name]) {
        return EXAMPLE_DATA[f.name];
      }
      // Generate generic example if not in EXAMPLE_DATA
      if (f.isRequired && !f.hasDefaultValue) {
        return `sample_${f.name}`;
      }
      return '';
    });
    mainSheet.addRow(exampleRow);

    // Style the header row - highlight required fields
    mainSheet.getRow(1).eachCell((cell, colNumber) => {
      const field = templateFields[colNumber - 1];

      // Required fields get yellow background
      if (field.isRequired && !field.hasDefaultValue) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF9E79F' },
        };
      }

      cell.font = { bold: true };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });

    // ============ INSTRUCTIONS SHEET ============
    const instructionsSheet = workbook.addWorksheet('Instructions');
    instructionsSheet.columns = [{ width: 80 }];

    // Build required fields list from schema
    const requiredFieldsList = templateFields
      .filter((f) => f.isRequired && !f.hasDefaultValue)
      .map((f) => `• ${f.name}`);

    // Build optional fields list from schema
    const optionalFieldsList = templateFields
      .filter((f) => !f.isRequired || f.hasDefaultValue)
      .map((f) => `• ${f.name}`);

    const instructions = [
      {
        text: '📋 STUDENT IMPORT TEMPLATE - INSTRUCTIONS',
        bold: true,
        size: 16,
      },
      { text: '' },
      { text: '⚠️ REQUIRED FIELDS (Yellow Background):', bold: true, size: 12 },
      ...requiredFieldsList.map((text) => ({ text })),
      { text: '' },
      { text: '📝 OPTIONAL FIELDS:', bold: true, size: 12 },
      ...optionalFieldsList.map((text) => ({ text })),
      { text: '' },
      { text: '🎓 CLASS SELECTION:', bold: true, size: 12 },
      {
        text: '• classLevel - Enter the class level (e.g., JSS1, JSS2, SS1, SS2)',
      },
      { text: '• classSection - Enter the section (e.g., A, B, C)' },
      { text: '• Both must match existing classes in your school' },
      {
        text: '• Example: For class JSS1A, use classLevel="JSS1" and classSection="A"',
      },
      { text: '' },
      { text: '📧 PARENT INFORMATION:', bold: true, size: 12 },
      {
        text: '• If parentEmail is provided, system will create/link parent account',
      },
      {
        text: '• If parent email already exists, student will be linked to existing parent',
      },
      {
        text: '• Parents will receive welcome emails with auto-generated passwords',
      },
      {
        text: '• Parent fields: parentFirstName, parentLastName, parentEmail, parentPhoneNumber, parentRelationship',
      },
      { text: '' },
      { text: '✅ IMPORTANT NOTES:', bold: true, size: 12 },
      { text: '• Do NOT modify column headers' },
      { text: '• Delete the example row before importing your data' },
      { text: '• Email addresses must be unique across all students' },
      { text: '• Candidate numbers must be unique' },
      { text: '• Date format for dob: YYYY-MM-DD (e.g., 2010-05-15)' },
      {
        text: '• Passwords will be auto-generated and sent via email to students',
      },
      {
        text: '• Class level and section must exactly match existing classes in the school',
      },
      { text: '' },
      { text: '📝 FIELD DESCRIPTIONS:', bold: true, size: 12 },
      { text: '• candidateNumber: Unique student identification number' },
      { text: '• email: Student email address (must be unique)' },
      { text: '• phoneNumber: Student contact number' },
      { text: '• gender: Male/Female/Other' },
      { text: '• dob: Date of birth in YYYY-MM-DD format' },
      { text: '• examScore: Entrance examination score (if applicable)' },
      { text: '• previousSchool: Name of previous primary school' },
      { text: '• LGA: Local Government Area' },
      { text: '• medicalConditions: Any relevant medical information' },
      { text: '• emergencyContactName: Name of emergency contact person' },
      { text: '• emergencyPhoneNumber: Emergency contact phone number' },
      { text: '' },
      {
        text: '💾 When ready, save this file and upload it to the bulk import page.',
        bold: true,
      },
      {
        text: '🔄 The system will validate all data before importing.',
        bold: true,
      },
    ];

    instructions.forEach((instruction) => {
      const row = instructionsSheet.addRow([instruction.text]);
      const cell = row.getCell(1);

      if (instruction.bold) {
        cell.font = { bold: true, size: instruction.size || 11 };
      }

      cell.alignment = { wrapText: true, vertical: 'top' };
    });

    // ============ SAVE WORKBOOK ============
    await workbook.xlsx.writeFile(OUTPUT_FILE);
    console.log(`✅ Student template generated: ${OUTPUT_FILE}`);
    console.log(`📊 Total fields: ${templateFields.length}`);
    console.log(`📊 Required fields: ${requiredFieldsList.length}`);
    console.log(`📊 Optional fields: ${optionalFieldsList.length}`);

    return OUTPUT_FILE;
  } catch (error) {
    console.error('❌ Error generating student template:', error);
    throw error;
  }
}

// CLI usage
if (require.main === module) {
  generateStudentTemplate()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
