import { prisma } from '../../config/prisma.js';
import { assertTeacherOwnsCourse } from '../../utils/courseAccess.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';

function averageNumbers(values) {
  if (!values.length) return null;
  const total = values.reduce((sum, val) => sum + Number(val), 0);
  return Number((total / values.length).toFixed(2));
}

export async function getStudentDashboard(studentId) {
  const courseWhere = {
    isPublished: true,
    class: { students: { some: { studentId } } },
  };

  const [enrolledCourseCount, courses, assignments, submittedIds, recentSubmissions, recentAttempts] =
    await Promise.all([
      prisma.course.count({ where: courseWhere }),
      prisma.course.findMany({
        where: courseWhere,
        take: 6,
        orderBy: { updatedAt: 'desc' },
        include: {
          class: { select: { id: true, name: true } },
          subject: { select: { id: true, name: true } },
          teacher: { select: { id: true, fullName: true } },
        },
      }),
      prisma.assignment.findMany({
        where: { course: courseWhere, dueDate: { gte: new Date() } },
        orderBy: { dueDate: 'asc' },
        take: 10,
        include: { course: { select: { id: true, title: true } } },
      }),
      prisma.submission.findMany({
        where: { studentId },
        select: { assignmentId: true },
      }),
      prisma.submission.findMany({
        where: { studentId, score: { not: null } },
        orderBy: { gradedAt: 'desc' },
        take: 5,
        include: {
          assignment: { select: { id: true, title: true, maxScore: true, courseId: true } },
        },
      }),
      prisma.quizAttempt.findMany({
        where: { studentId, status: 'SUBMITTED' },
        orderBy: { submittedAt: 'desc' },
        take: 5,
        include: {
          quiz: { select: { id: true, title: true, maxScore: true, courseId: true } },
        },
      }),
    ]);

  const submittedSet = new Set(submittedIds.map((s) => s.assignmentId));
  const pendingAssignments = assignments.filter((a) => !submittedSet.has(a.id)).slice(0, 5);

  return {
    stats: {
      enrolledCourseCount,
      pendingAssignmentsCount: pendingAssignments.length,
      gradedAssignmentsCount: recentSubmissions.length,
      completedQuizzesCount: recentAttempts.length,
    },
    enrolledCourses: courses,
    pendingAssignments,
    recentSubmissions,
    recentQuizAttempts: recentAttempts,
  };
}

export async function getStudentCoursesProgress(studentId, query) {
  const { page, limit, skip } = parsePagination(query);
  const where = {
    isPublished: true,
    class: { students: { some: { studentId } } },
  };

  const [courses, total] = await Promise.all([
    prisma.course.findMany({
      where,
      skip,
      take: limit,
      orderBy: { updatedAt: 'desc' },
      include: {
        class: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true } },
        teacher: { select: { id: true, fullName: true } },
        assignments: {
          select: {
            id: true,
            submissions: { where: { studentId }, select: { id: true, score: true } },
          },
        },
        quizzes: {
          where: { isPublished: true },
          select: {
            id: true,
            attempts: {
              where: { studentId, status: 'SUBMITTED' },
              select: { id: true, score: true },
            },
          },
        },
      },
    }),
    prisma.course.count({ where }),
  ]);

  const items = courses.map((course) => {
    const totalAssignments = course.assignments.length;
    const submittedAssignments = course.assignments.filter((a) => a.submissions.length > 0).length;
    const assignmentScores = course.assignments
      .flatMap((a) => a.submissions)
      .map((s) => s.score)
      .filter((s) => s !== null && s !== undefined);

    const totalQuizzes = course.quizzes.length;
    const completedQuizzes = course.quizzes.filter((q) => q.attempts.length > 0).length;
    const quizScores = course.quizzes
      .flatMap((q) => q.attempts)
      .map((a) => a.score)
      .filter((s) => s !== null && s !== undefined);

    const totalTasks = totalAssignments + totalQuizzes;
    const completedTasks = submittedAssignments + completedQuizzes;

    return {
      courseId: course.id,
      title: course.title,
      className: course.class.name,
      subjectName: course.subject.name,
      teacherName: course.teacher.fullName,
      totalAssignments,
      submittedAssignments,
      averageAssignmentScore: averageNumbers(assignmentScores),
      totalQuizzes,
      completedQuizzes,
      averageQuizScore: averageNumbers(quizScores),
      completionPercent: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
    };
  });

  return { items, meta: buildPaginationMeta(page, limit, total) };
}

export async function getCourseStudentsProgress(courseId, teacherId, query) {
  const course = await assertTeacherOwnsCourse(courseId, teacherId);
  const { page, limit, skip } = parsePagination(query);

  const [enrollments, total] = await Promise.all([
    prisma.classStudent.findMany({
      where: { classId: course.classId },
      skip,
      take: limit,
      include: {
        student: {
          select: {
            id: true,
            fullName: true,
            email: true,
            studentProfile: { select: { studentCode: true } },
            submissions: {
              where: { assignment: { courseId } },
              select: { id: true, score: true },
            },
            quizAttempts: {
              where: { quiz: { courseId }, status: 'SUBMITTED' },
              select: { id: true, score: true },
            },
          },
        },
      },
      orderBy: { enrolledAt: 'asc' },
    }),
    prisma.classStudent.count({ where: { classId: course.classId } }),
  ]);

  const items = enrollments.map(({ student }) => {
    const assignScores = student.submissions
      .map((s) => s.score)
      .filter((s) => s !== null && s !== undefined);
    const quizScores = student.quizAttempts
      .map((a) => a.score)
      .filter((s) => s !== null && s !== undefined);

    return {
      studentId: student.id,
      fullName: student.fullName,
      email: student.email,
      studentCode: student.studentProfile?.studentCode || null,
      submittedAssignments: student.submissions.length,
      averageAssignmentScore: averageNumbers(assignScores),
      completedQuizzes: student.quizAttempts.length,
      averageQuizScore: averageNumbers(quizScores),
    };
  });

  return { items, meta: buildPaginationMeta(page, limit, total) };
}
