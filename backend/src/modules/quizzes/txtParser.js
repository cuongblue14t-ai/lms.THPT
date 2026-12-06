import { AppError } from '../../utils/response.js';

const MAX_IMPORT_QUESTIONS = 200;
const EXPLICIT_CAU_RE = /^(?:Câu|Cau)\s*(\d+)\s*[:.)\-]?\s*(.*)$/i;
const QUESTION_START_RE = /^(?:(?:Câu|Cau)\s*(\d+)\s*[:.)\-]?|(\d+)\s*[.)])\s*(.*)$/i;
const OPTION_LINE_RE = /^(\*)?\s*\(?([A-Da-d])\)?\s*[.):]\s*(.+)$/;
const ANSWER_LINE_RE =
  /^(?:Đáp\s*án(?:\s*đúng)?|Dap\s*an(?:\s*dung)?|Answer|Ans|Key|Chọn)\s*[:.\-]?\s*[\[(]?\s*([A-Da-d])\s*[\])]?(?:\b|[^A-Za-zÀ-ỹ])/i;
const TRAILING_KEY_PREFIX_RE = /^(?:Bảng\s*)?(?:Đáp\s*án(?:\s*đúng)?|Dap\s*an|Answer\s*Key|Key)\b/i;

function cleanMarkdownLine(rawLine) {
  return String(rawLine || '')
    .trim()
    .replace(/^[-•✅✔👉]+\s*/u, '')
    .replace(/\*\*|__/g, '')
    .trim();
}

function splitInlineOptions(line) {
  if (!/^(\*)?\s*\(?[A-Da-d]\)?\s*[.):]\s+/i.test(line)) {
    return [line];
  }
  return line
    .split(/\s+(?=\*?\s*\(?[A-Da-d]\)?\s*[.):]\s+)/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function isOptionOrAnswer(line) {
  return OPTION_LINE_RE.test(line) || ANSWER_LINE_RE.test(line);
}

function extractTrailingAnswerMap(lines) {
  let lastOptionIdx = -1;
  for (let i = 0; i < lines.length; i += 1) {
    const parts = splitInlineOptions(lines[i]);
    if (parts.some((part) => OPTION_LINE_RE.test(part))) {
      lastOptionIdx = i;
    }
  }
  if (lastOptionIdx === -1) {
    return { contentLines: lines, answerMap: new Map() };
  }

  let tailStartIdx = -1;
  for (let i = lastOptionIdx + 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line) continue;
    if (TRAILING_KEY_PREFIX_RE.test(line) && !ANSWER_LINE_RE.test(line)) {
      tailStartIdx = i;
      break;
    }
    if (TRAILING_KEY_PREFIX_RE.test(line) && /\d+\s*[:.\-)\s]\s*[A-Da-d]\b/i.test(line)) {
      tailStartIdx = i;
      break;
    }
    if (/(?:(?:Câu|Cau)\s*\d+|\b\d+)\s*[:.\-)]\s*[A-Da-d]\b/i.test(line)) {
      tailStartIdx = i;
      break;
    }
  }

  if (tailStartIdx === -1) {
    return { contentLines: lines, answerMap: new Map() };
  }

  const tailText = lines.slice(tailStartIdx).join(' ');
  const pairRegex = /(?:(?:Câu|Cau)\s*)?(\d+)\s*[:.\-)\s]\s*([A-Da-d])(?=\b|[^A-Za-zÀ-ỹ])/gi;
  const answerMap = new Map();
  let match = pairRegex.exec(tailText);
  while (match) {
    answerMap.set(Number(match[1]), match[2].toUpperCase());
    match = pairRegex.exec(tailText);
  }

  return {
    contentLines: answerMap.size > 0 ? lines.slice(0, tailStartIdx) : lines,
    answerMap,
  };
}

function splitByBlankLines(lines) {
  const blocks = [];
  let current = [];
  for (const line of lines) {
    if (!line) {
      if (current.length > 0) {
        blocks.push(current);
        current = [];
      }
      continue;
    }
    current.push(line);
  }
  if (current.length > 0) blocks.push(current);
  return blocks;
}

function splitByQuestionAnchors(lines) {
  const blocks = [];
  let current = [];
  let sawOptionInCurrent = false;

  for (const line of lines) {
    const nonOptOrAns = !isOptionOrAnswer(line);
    const isExplicitCau = nonOptOrAns && EXPLICIT_CAU_RE.test(line);
    const isNumberedAnchor = nonOptOrAns && QUESTION_START_RE.test(line) && (current.length === 0 || sawOptionInCurrent);

    if (isExplicitCau || isNumberedAnchor) {
      if (current.length > 0) blocks.push(current);
      current = [line];
      sawOptionInCurrent = false;
      continue;
    }

    if (current.length > 0) {
      if (splitInlineOptions(line).some((part) => OPTION_LINE_RE.test(part))) {
        sawOptionInCurrent = true;
      }
      current.push(line);
    }
  }
  if (current.length > 0) blocks.push(current);
  return blocks;
}

function splitIntoQuestionBlocks(rawText) {
  const lines = String(rawText || '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(cleanMarkdownLine);

  const { contentLines, answerMap } = extractTrailingAnswerMap(lines);
  const nonEmpty = contentLines.filter(Boolean);
  const hasExplicitQuestions = nonEmpty.some(
    (line) => QUESTION_START_RE.test(line) && !isOptionOrAnswer(line),
  );

  const blocks = hasExplicitQuestions
    ? splitByQuestionAnchors(nonEmpty)
    : splitByBlankLines(contentLines);
  return { blocks, answerMap };
}

function parseSingleQuestionBlock(blockLines, seqIndex, trailingAnswerMap) {
  const expandedLines = blockLines.flatMap(splitInlineOptions);
  const firstMatch = expandedLines[0]?.match(QUESTION_START_RE);
  const explicitNumber = firstMatch ? Number(firstMatch[1] || firstMatch[2]) : null;
  const displayNumber = explicitNumber || seqIndex;

  const questionParts = [];
  const options = {};
  let correctOption = null;
  let seenOption = false;

  for (let i = 0; i < expandedLines.length; i += 1) {
    const line = expandedLines[i];
    const answerMatch = line.match(ANSWER_LINE_RE);
    if (answerMatch) {
      correctOption = answerMatch[1].toUpperCase();
      continue;
    }

    const optionMatch = line.match(OPTION_LINE_RE);
    if (optionMatch) {
      seenOption = true;
      const letter = optionMatch[2].toUpperCase();
      options[letter] = optionMatch[3].trim();
      if (optionMatch[1] && !correctOption) correctOption = letter;
      continue;
    }

    if (!seenOption) {
      const cleaned = i === 0 && firstMatch ? firstMatch[3].trim() : line;
      if (cleaned) questionParts.push(cleaned);
    }
  }

  if (!correctOption) {
    correctOption = trailingAnswerMap.get(displayNumber) || trailingAnswerMap.get(seqIndex) || null;
  }

  const content = questionParts.join('\n').trim();
  const label = content
    ? `Câu ${displayNumber} ("${content.slice(0, 35)}${content.length > 35 ? '...' : ''}")`
    : `Câu số ${displayNumber}`;

  if (!content) {
    throw new AppError(400, 'INVALID_TXT_FORMAT', `${label}: Thiếu nội dung câu hỏi.`);
  }
  for (const letter of ['A', 'B', 'C', 'D']) {
    if (!options[letter]) {
      throw new AppError(400, 'INVALID_TXT_FORMAT', `${label}: Thiếu hoặc trống đáp án ${letter}.`);
    }
  }
  if (!correctOption || !['A', 'B', 'C', 'D'].includes(correctOption)) {
    throw new AppError(
      400,
      'INVALID_TXT_FORMAT',
      `${label}: Thiếu đáp án đúng (thêm dòng "Đáp án: A" hoặc đánh dấu "*A.").`,
    );
  }

  return {
    content,
    optionA: options.A,
    optionB: options.B,
    optionC: options.C,
    optionD: options.D,
    correctOption,
  };
}

export function parseQuizQuestionsFromText(rawText) {
  const { blocks, answerMap } = splitIntoQuestionBlocks(rawText);
  if (blocks.length === 0) {
    throw new AppError(
      400,
      'EMPTY_TXT_FILE',
      'Không tìm thấy câu hỏi nào hợp lệ. Vui lòng kiểm tra lại định dạng.',
    );
  }
  if (blocks.length > MAX_IMPORT_QUESTIONS) {
    throw new AppError(
      400,
      'TOO_MANY_QUESTIONS',
      `Mỗi lần nhập chỉ hỗ trợ tối đa ${MAX_IMPORT_QUESTIONS} câu hỏi.`,
    );
  }

  return blocks.map((blockLines, idx) =>
    parseSingleQuestionBlock(blockLines, idx + 1, answerMap),
  );
}
