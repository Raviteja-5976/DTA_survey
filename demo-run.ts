import { createAssessmentEngine } from "./src/index.ts";

async function main() {
  const engine = createAssessmentEngine();

  const started = await engine.startAssessment();

  if (!started.ok) throw new Error(started.error.message);

  let question = started.data.firstQuestion;

  console.log("Assessment started!");

  for (let i = 0; i < 20; i++) {
    console.log(`\nQuestion ${i + 1}: ${question.questionId}`);

    const result = await engine.submitAnswer({
      sessionId: started.data.sessionId,
      questionId: question.questionId,
      selectedOptionId: (["A", "B", "C", "D"][i % 4]) as "A" | "B" | "C" | "D"
    });

    if (!result.ok) throw new Error(result.error.message);

    if (result.data.nextQuestion) {
      question = result.data.nextQuestion;
    }
  }

  const completed = await engine.completeAssessment({
    sessionId: started.data.sessionId
  });

  if (!completed.ok) throw new Error(completed.error.message);

  console.log("\nASSESSMENT COMPLETED");
  console.log("Answers:", completed.data.report.questionsAnswered);
  console.log("Career results:");

  console.table(
    completed.data.report.allCareerResults.map(c => ({
      rank: c.rank,
      career: c.careerId,
      compatibility: c.compatibilityPercentage + "%",
      status: c.rankingStatus,
      confidence: c.confidence.evidenceLabel
    }))
  );
}

main().catch(console.error);
