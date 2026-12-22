import { createAssessmentEngine } from "./src/index.ts";
import questionBank from "./data/questions.json";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

async function main() {
  const engine = createAssessmentEngine();
  const questions = questionBank.questions;
  const terminal = createInterface({ input: stdin, output: stdout });

  try {
    const started = await engine.startAssessment();
    if (!started.ok) throw new Error(started.error.message);

    const sessionId = started.data.sessionId;
    let question = started.data.firstQuestion;

    for (let i = 0; i < 20; i++) {
      const bankQuestion = questions.find(
        q => q.id === question.questionId
      );

      if (!bankQuestion) {
        throw new Error(`Question not found: ${question.questionId}`);
      }

      console.clear();
      console.log("==========================================");
      console.log("       DEVTRACK CAREER ASSESSMENT");
      console.log("==========================================");
      console.log(`Question ${i + 1} of 20`);
      console.log(`ID: ${bankQuestion.id}`);
      console.log(`Category: ${bankQuestion.evidenceCategory}`);
      console.log("\n" + bankQuestion.prompt + "\n");

      bankQuestion.options.forEach((option, index) => {
        console.log(`${index + 1}. ${option.label}`);
      });

      let choice: number;

      while (true) {
        const input = await terminal.question("\nChoose your answer (1-4): ");
        choice = Number(input);

        if (Number.isInteger(choice) && choice >= 1 && choice <= 4) break;
        console.log("Invalid choice. Enter 1, 2, 3, or 4.");
      }

      const selectedOptionId = (["A", "B", "C", "D"] as const)[choice - 1];
      if (!selectedOptionId) throw new Error(`Invalid choice: ${choice}`);

      const result = await engine.submitAnswer({
        sessionId,
        questionId: question.questionId,
        selectedOptionId
      });

      if (!result.ok) throw new Error(result.error.message);

      if (result.data.nextQuestion) {
        question = result.data.nextQuestion;
      }
    }

    const completed = await engine.completeAssessment({ sessionId });
    if (!completed.ok) throw new Error(completed.error.message);

    console.clear();
    console.log("==========================================");
    console.log("          ASSESSMENT COMPLETED");
    console.log("==========================================");
    console.log("Answers:", completed.data.report.questionsAnswered);
    console.log("\nCAREER COMPATIBILITY RESULTS:\n");

    console.table(
      completed.data.report.allCareerResults.map(c => ({
        rank: c.rank,
        career: c.careerId,
        compatibility: `${c.compatibilityPercentage}%`,
        status: c.rankingStatus,
        confidence: c.confidence.evidenceLabel
      }))
    );
  } finally {
    terminal.close();
  }
}

main().catch(error => {
  console.error("Assessment error:", error);
  process.exitCode = 1;
});
