interface StudentRejectedEmailProps {
    studentName: string;
    schoolName: string;
    reason?: string;
}
export declare const StudentRejectedEmail: ({ studentName, schoolName, reason, }: StudentRejectedEmailProps) => string;
export {};
