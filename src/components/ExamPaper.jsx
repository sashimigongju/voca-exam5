function QuestionGrid({ questions, showAnswers }) {
  const rows = Math.ceil(questions.length / 2)
  const columns = [questions.slice(0, rows), questions.slice(rows)]
  return (
    <div
      className="question-grid"
      style={{ height: `${Math.min(265, Math.max(10.6, rows * 10.6))}mm` }}
    >
      {columns.map((column, columnIndex) => (
        <div className="question-column" key={columnIndex} style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
          {column.map((question) => (
            <div
              className={question.definition ? 'question-row definition-row' : 'question-row'}
              key={question.number}
            >
              <div className="question-number">{question.number}</div>
              <div className="question-prompt">{question.prompt}</div>
              <div
                className={`question-answer ${showAnswers ? 'filled-answer' : ''}`}
              >
                {showAnswers ? question.answer : ''}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

export default function PrintablePage({ document }) {
  const first = document.questions[0]?.number ?? 0
  const last = document.questions.at(-1)?.number ?? 0
  const answer = document.type === 'answer'
  return (
    <article
      className={`print-page ${document.largePrint ? 'large-print' : ''} ${answer ? 'answer-page' : 'exam-page'} ${document.breakAfter ? 'print-page-break' : 'print-page-last'}`}
    >
      <header className="paper-header">
        <div className="paper-title">
          {answer ? '단어 시험 정답지' : '단어 시험지'} (
          {document.pageIndex + 1}/{document.pageCount})
        </div>
        <div className="paper-subtitle">
          {document.bookName} · {document.summary} ·{' '}
          {document.order === 'random' ? '랜덤' : '순서대로'} · {first}–{last}번
        </div>
        <div className="paper-student-info">
          {document.studentName ? (
            <span>
              이름 <strong>{document.studentName}</strong>
            </span>
          ) : (
            <span className="blank-student-name">
              이름 <i />
            </span>
          )}
          {!answer && (
            <span className="blank-date">
              날짜{' '}
              {document.examDate ? <strong>{document.examDate}</strong> : <i />}
            </span>
          )}
        </div>
      </header>
      <QuestionGrid questions={document.questions} showAnswers={answer} />
      <div className="paper-note">
        {answer
          ? '정답지'
          : document.questions.every(q => q.definition)
            ? '영어 풀이에 해당하는 단어를 쓰세요.'
          : document.questions.some(q => q.definition)
            ? '각 문항에 맞는 단어나 뜻을 쓰세요.'
          : document.direction === 'en-ko'
            ? '영어 단어를 보고 한국어 뜻을 쓰세요.'
            : '한국어 뜻을 보고 영어를 쓰세요.'}{' '}
        · {first}–{last}번
      </div>
    </article>
  )
}

