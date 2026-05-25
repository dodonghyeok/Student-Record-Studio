import { Router } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

router.post("/generate", async (req, res) => {
  const {
    area,
    grade,
    targetLength,
    subjectName,
    changcheArea,
    studentCase,
    careerGoal,
    keywords,
    writingStyle,
    includeStats,
    includeCareer,
    firstPerson,
  } = req.body;

  if (!area || !grade || !targetLength || !studentCase) {
    res.status(400).json({ error: "필수 항목이 누락되었습니다." });
    return;
  }

  let areaStr = area;
  if (area === "교과 세특" && subjectName) areaStr = `${subjectName} 교과 세부능력 및 특기사항`;
  if (area === "창의적 체험활동" && changcheArea) areaStr = `창의적 체험활동 ${changcheArea}`;

  let styleInstruction = "담담하고 객관적인 관찰자 시점으로 작성하세요.";
  if (writingStyle === "분석적") styleInstruction = "사실에 기반하여 학생의 역량과 성취를 분석적으로 서술하세요.";
  if (writingStyle === "따뜻한 서사형") styleInstruction = "학생의 성장과 변화가 드러나도록 따뜻하고 인간적인 이야기 형식으로 서술하세요.";

  const systemPrompt = `당신은 대한민국 중고등학교 담당 교사입니다. 학교생활기록부를 작성하는 전문가입니다.
주어진 정보를 바탕으로 ${areaStr} 항목을 직접 작성해주세요.

[작성 규칙]
- 목표 글자 수: ${targetLength} 내외 (반드시 지킬 것)
- 문체: ${styleInstruction}
${firstPerson ? "- 교사 1인칭 관찰 시점으로 작성 ('~하는 모습을 보임', '~라고 판단됨' 등의 표현 사용)\n" : ""}- 주어는 학생 이름 대신 '이 학생', '본 학생' 또는 생략
${keywords && keywords.length > 0 ? `- 다음 키워드가 자연스럽게 녹아들도록 작성: ${keywords.join(", ")}\n` : ""}- 자연스럽고 유려한 한국어로 작성
${includeStats ? "- 활동의 구체성을 높이기 위해 횟수, 빈도, 성취 정도 등 정량적 표현을 적절히 포함\n" : ""}${includeCareer && careerGoal ? `- 학생의 진로희망(${careerGoal})과 연계하여 활동의 의미를 자연스럽게 강조\n` : ""}
[반드시 제외할 항목 - 2026 학교생활기록부 기재요령]
대회 수상 실적, 소논문 활동, 자격증 취득, 외부 기관명, 특정 단체명, 봉사 시간 수치, 교외 활동 내용은 절대 포함하지 마세요.

결과는 완성된 생활기록부 문장만 출력하세요. 설명, 제목, 부연 없이 바로 본문만 작성하세요.`;

  const userMessage = `[학년] ${grade}
[작성 영역] ${areaStr}
[학생 주요 사례 및 특이사항]
${studentCase}${careerGoal ? `\n[진로 희망] ${careerGoal}` : ""}`;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-5.4",
      max_completion_tokens: 2048,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error({ err }, "AI generation failed");
    res.write(`data: ${JSON.stringify({ error: "AI 생성 중 오류가 발생했습니다." })}\n\n`);
    res.end();
  }
});

export default router;
