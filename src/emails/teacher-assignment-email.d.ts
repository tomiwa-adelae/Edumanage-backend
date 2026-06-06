export declare const TeacherAssignmentEmail: ({ teacherName, schoolName, type, className, subjects, dashboardUrl, }: {
    teacherName: string;
    schoolName: string;
    type: "CLASS" | "SUBJECT" | "BOTH";
    className?: string;
    subjects?: string[];
    dashboardUrl: string;
}) => string;
