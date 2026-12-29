export function buildCourseOutlinePrompt(input: {
  topic: string;
  category: string;
  difficulty: string;
  chapterCount: number;
  duration: string;
  description?: string;
}): string {
  return `Create a structured, comprehensive course syllabus as strict JSON.

Course parameters:
- Topic: ${input.topic}
- Category: ${input.category}
- Difficulty: ${input.difficulty}
- Target Duration: ${input.duration}
- Number of Chapters: ${input.chapterCount}
${input.description ? `- Additional Context: ${input.description}` : ""}

Return ONLY a valid JSON object matching this exact structure:
{
  "title": "Engaging, concise course title",
  "description": "2-3 sentence overview of what learners will achieve",
  "category": "${input.category}",
  "difficulty": "${input.difficulty}",
  "estimatedDuration": "${input.duration}",
  "prerequisites": ["Prerequisite 1", "Prerequisite 2"],
  "chapters": [
    {
      "index": 0,
      "title": "Chapter title",
      "summary": "Clear 1-2 sentence chapter summary",
      "durationMinutes": 20,
      "learningObjectives": ["Objective 1", "Objective 2", "Objective 3"]
    }
  ]
}

Rules:
- Generate exactly ${input.chapterCount} chapters indexed sequentially from 0 to ${input.chapterCount - 1}.
- Ensure logical progression from fundamentals to practical mastery.
- Output strict JSON only with no markdown fences or extra commentary.`;
}

export function buildChapterContentPrompt(input: {
  courseTitle: string;
  difficulty: string;
  chapterTitle: string;
  chapterSummary: string;
  learningObjectives: string[];
}): string {
  return `Write an in-depth, clear, practical lesson for a course chapter as strict JSON.

Course: ${input.courseTitle}
Difficulty: ${input.difficulty}
Chapter: ${input.chapterTitle}
Summary: ${input.chapterSummary}
Objectives: ${input.learningObjectives.join("; ")}

Return ONLY a valid JSON object matching this exact structure:
{
  "overview": "Engaging 2-3 sentence introduction explaining why this chapter matters",
  "sections": [
    {
      "heading": "Section title",
      "explanation": "Thorough explanation in 1-2 clear paragraphs",
      "keyPoints": ["Key point 1", "Key point 2", "Key point 3"],
      "codeExample": "Optional concise code example if relevant to the topic",
      "codeLanguage": "typescript"
    }
  ],
  "practicePrompt": "A concrete mini-exercise the learner can try right away",
  "takeaways": ["Takeaway 1", "Takeaway 2", "Takeaway 3"]
}

Rules:
- Include 3 to 4 sections.
- Omit codeExample and codeLanguage if the topic is non-technical.
- Output strict JSON only with no markdown fences.`;
}

export function buildQuizPrompt(input: {
  courseTitle: string;
  difficulty: string;
  chapterTitles: string[];
  questionCount: number;
}): string {
  return `Create a multiple-choice quiz testing comprehension of this course as strict JSON.

Course: ${input.courseTitle}
Difficulty: ${input.difficulty}
Chapters covered: ${input.chapterTitles.join(", ")}
Number of questions: ${input.questionCount}

Return ONLY a valid JSON object matching this exact structure:
{
  "questions": [
    {
      "question": "Clear question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": "Exact string matching one of the 4 options",
      "explanation": "Short explanation of why this answer is correct"
    }
  ]
}

Rules:
- Generate exactly ${input.questionCount} questions.
- Every question must have exactly 4 distinct options.
- correctAnswer MUST exactly equal one of the 4 options.
- Output strict JSON only with no markdown fences.`;
}

export function buildVideoAnalysisPrompt(input: {
  title: string;
  transcript: string;
}): string {
  const truncatedTranscript = input.transcript.slice(0, 14000);
  return `Analyze this educational YouTube video transcript and turn it into structured study material as strict JSON.

Video Title: ${input.title}
Transcript excerpt:
"""
${truncatedTranscript}
"""

Return ONLY a valid JSON object matching this exact structure:
{
  "summary": "Concise 3-4 sentence executive summary of the video",
  "keyConcepts": ["Concept 1", "Concept 2", "Concept 3", "Concept 4", "Concept 5"],
  "studyNotesMarkdown": "## Main Ideas\\n- Structured markdown notes with headings and bullet points",
  "quizQuestions": [
    {
      "question": "Question based on the video",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": "Exact match to one option",
      "explanation": "Why this is correct"
    }
  ]
}

Rules:
- Generate 3 quiz questions.
- Output strict JSON only with no markdown fences.`;
}
