import {
  boolean,
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const courseforgeSchema = pgSchema("courseforge");

export const difficultyEnum = courseforgeSchema.enum("course_difficulty", [
  "beginner",
  "intermediate",
  "advanced",
]);

export const userRoleEnum = courseforgeSchema.enum("user_role", [
  "learner",
  "admin",
]);

export const users = courseforgeSchema.table(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    role: userRoleEnum("role").default("learner").notNull(),
    avatarUrl: text("avatar_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email)],
);

export interface CourseOutlineChapter {
  index: number;
  title: string;
  summary: string;
  durationMinutes: number;
  learningObjectives: string[];
}

export interface CourseOutlineData {
  title: string;
  description: string;
  category: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedDuration: string;
  prerequisites: string[];
  chapters: CourseOutlineChapter[];
}

export const courses = courseforgeSchema.table(
  "courses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 180 }).notNull(),
    description: text("description").notNull(),
    topic: varchar("topic", { length: 200 }).notNull(),
    category: varchar("category", { length: 80 }).notNull(),
    difficulty: difficultyEnum("difficulty").notNull().default("beginner"),
    duration: varchar("duration", { length: 60 }).notNull().default("2 hours"),
    includeVideo: boolean("include_video").notNull().default(true),
    bannerUrl: text("banner_url"),
    isPublished: boolean("is_published").notNull().default(false),
    chapterCount: integer("chapter_count").notNull().default(0),
    outlineJson: jsonb("outline_json").$type<CourseOutlineData>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("courses_user_id_idx").on(table.userId),
    index("courses_published_idx").on(table.isPublished),
    index("courses_category_idx").on(table.category),
  ],
);

export interface ChapterSection {
  heading: string;
  explanation: string;
  keyPoints: string[];
  codeExample?: string;
  codeLanguage?: string;
}

export interface ChapterContentData {
  overview: string;
  sections: ChapterSection[];
  practicePrompt: string;
  takeaways: string[];
}

export const chapters = courseforgeSchema.table(
  "chapters",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    chapterIndex: integer("chapter_index").notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    summary: text("summary").notNull(),
    durationMinutes: integer("duration_minutes").notNull().default(15),
    contentJson: jsonb("content_json").$type<ChapterContentData>(),
    videoId: varchar("video_id", { length: 32 }),
    videoTitle: varchar("video_title", { length: 240 }),
    generatedAt: timestamp("generated_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("chapters_course_index_unique").on(
      table.courseId,
      table.chapterIndex,
    ),
    index("chapters_course_id_idx").on(table.courseId),
  ],
);

export interface QuizQuestion {
  question: string;
  options: [string, string, string, string];
  correctAnswer: string;
  explanation: string;
}

export const quizzes = courseforgeSchema.table(
  "quizzes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    difficulty: difficultyEnum("difficulty").notNull().default("beginner"),
    questionsJson: jsonb("questions_json").$type<QuizQuestion[]>().notNull(),
    bestScore: integer("best_score"),
    attempts: integer("attempts").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("quizzes_course_id_idx").on(table.courseId)],
);

export const chapterProgress = courseforgeSchema.table(
  "chapter_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    chapterId: uuid("chapter_id")
      .notNull()
      .references(() => chapters.id, { onDelete: "cascade" }),
    completedAt: timestamp("completed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("chapter_progress_unique").on(table.userId, table.chapterId),
    index("chapter_progress_user_course_idx").on(table.userId, table.courseId),
  ],
);

export interface VideoAnalysisResult {
  summary: string;
  keyConcepts: string[];
  studyNotesMarkdown: string;
  quizQuestions: QuizQuestion[];
}

export const videoAnalyses = courseforgeSchema.table(
  "video_analyses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    youtubeUrl: text("youtube_url").notNull(),
    videoId: varchar("video_id", { length: 32 }).notNull(),
    title: varchar("title", { length: 240 }).notNull(),
    analysisJson: jsonb("analysis_json").$type<VideoAnalysisResult>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("video_analyses_user_id_idx").on(table.userId)],
);
