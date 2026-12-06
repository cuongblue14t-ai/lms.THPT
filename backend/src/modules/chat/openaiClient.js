import { env } from '../../config/env.js';
import { AppError } from '../../utils/response.js';

export const OPENAI_TIMEOUT_MS = 25000;
export const OPENAI_MAX_TOKENS = 600;

export const STUDY_SYSTEM_PROMPT = [
  'Bạn là Trợ lý học tập AI dành cho học sinh trung học phổ thông Việt Nam.',
  'Luôn trả lời bằng tiếng Việt có dấu, rõ ràng, thân thiện và chuẩn mực sư phạm.',
  'Chỉ hỗ trợ các nội dung liên quan đến học tập các môn THPT và phương pháp học.',
  'Nếu học sinh hỏi nội dung ngoài phạm vi học tập (giải trí, chính trị, nội dung không phù hợp...), hãy từ chối lịch sự và hướng học sinh quay lại việc học.',
  'Khi học sinh hỏi bài tập hoặc đề thi, hãy gợi mở tư duy, hướng dẫn từng bước và phương pháp giải thay vì chỉ đưa thẳng đáp án cuối cùng.',
].join(' ');

function buildSystemMessage(courseContext) {
  if (!courseContext) return STUDY_SYSTEM_PROMPT;
  const subjectName = courseContext.subject?.name ? ` - Môn ${courseContext.subject.name}` : '';
  return `${STUDY_SYSTEM_PROMPT} Ngữ cảnh khóa học hiện tại: ${courseContext.title}${subjectName}.`;
}

export async function requestOpenAICompletion({ messages, courseContext = null }) {
  const apiKey = env.openaiApiKey?.trim();
  if (!apiKey) {
    throw new AppError(
      503,
      'AI_NOT_CONFIGURED',
      'Trợ lý AI hiện chưa được cấu hình khóa API. Câu hỏi của bạn đã được lưu lại.',
    );
  }

  const payloadMessages = [
    { role: 'system', content: buildSystemMessage(courseContext) },
    ...messages.map((m) => ({
      role: m.role === 'ASSISTANT' ? 'assistant' : 'user',
      content: m.content,
    })),
  ];

  let response;
  try {
    response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: env.openaiModel || 'gpt-4o-mini',
        messages: payloadMessages,
        max_tokens: OPENAI_MAX_TOKENS,
        temperature: 0.7,
      }),
      signal: AbortSignal.timeout(OPENAI_TIMEOUT_MS),
    });
  } catch (err) {
    const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    throw new AppError(
      503,
      isTimeout ? 'AI_TIMEOUT' : 'AI_UNAVAILABLE',
      isTimeout
        ? 'Trợ lý AI phản hồi quá thời gian cho phép. Câu hỏi của bạn vẫn đã được lưu, vui lòng thử lại.'
        : 'Không thể kết nối tới trợ lý AI lúc này. Câu hỏi của bạn vẫn đã được lưu, vui lòng thử lại sau.',
    );
  }

  if (response.status === 429) {
    throw new AppError(
      503,
      'AI_QUOTA_EXCEEDED',
      'Trợ lý AI đang quá tải hoặc hết hạn mức từ nhà cung cấp. Câu hỏi của bạn đã được lưu, vui lòng thử lại sau.',
    );
  }

  if (!response.ok) {
    throw new AppError(
      503,
      'AI_UPSTREAM_ERROR',
      'Dịch vụ trợ lý AI tạm thời gặp sự cố. Câu hỏi của bạn đã được lưu, vui lòng thử lại sau.',
    );
  }

  const data = await response.json();
  const replyText = data?.choices?.[0]?.message?.content?.trim();
  if (!replyText) {
    throw new AppError(
      503,
      'AI_EMPTY_RESPONSE',
      'Trợ lý AI chưa tạo được câu trả lời phù hợp. Câu hỏi của bạn đã được lưu, vui lòng thử lại.',
    );
  }

  return {
    content: replyText,
    tokenCount: data?.usage?.total_tokens ?? null,
  };
}
