import { useState } from 'react'
import { BOOKS } from './data/examBooks'
import RangePicker from './components/RangePicker'
import ExamPaper from './components/ExamPaper'
import './App.css'

const QUESTIONS_PER_PAGE = 50
const books = Object.fromEntries(BOOKS.map(book => [book.id, book]))

function getDayNumber(name) {
  return Number(String(name).match(/\d+/)?.[0] ?? 0)
}

function formatDayName(name) {
  return String(name).replace(/^Day\s*(\d+)$/i, (_, number) => {
    return `Day ${String(number).padStart(2, '0')}`
  })
}

function countWords(entries) {
  return entries.reduce((total, entry) => total + entry.words.length, 0)
}

function getOrderedNames(names, entries) {
  const selected = new Set(names)
  return entries
    .filter((entry) => selected.has(entry.name))
    .map((entry) => entry.name)
}

function getSummary(names, entries) {
  const ordered = getOrderedNames(names, entries)
  if (ordered.length === 0) return '선택 없음'

  const allDays = ordered.every((name) => /^Day\s*\d+$/i.test(name))
  if (!allDays) {
    return ordered.length <= 3
      ? ordered.join(', ')
      : `${ordered.slice(0, 3).join(', ')} 외 ${ordered.length - 3}개`
  }

  const numbers = ordered.map(getDayNumber)
  const continuous = numbers.every(
    (number, index) => number === numbers[0] + index,
  )

  if (ordered.length === 1) return formatDayName(ordered[0])
  if (continuous) {
    return `${formatDayName(ordered[0])}–${formatDayName(
      ordered[ordered.length - 1],
    )}`
  }
  return ordered.length <= 5
    ? ordered.map(formatDayName).join(', ')
    : `${ordered.slice(0, 5).map(formatDayName).join(', ')} 외 ${
        ordered.length - 5
      }개 Day`
}

function getWordCount(names, entries) {
  const selected = new Set(names)
  return entries.reduce(
    (total, entry) =>
      selected.has(entry.name) ? total + entry.words.length : total,
    0,
  )
}

function shuffle(items) {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[randomIndex]] = [result[randomIndex], result[index]]
  }
  return result
}

function splitPages(items) {
  const pages = []
  for (let index = 0; index < items.length; index += QUESTIONS_PER_PAGE) {
    pages.push(items.slice(index, index + QUESTIONS_PER_PAGE))
  }
  return pages
}

function makeQuestions(words, count, direction, order) {
  const ordered = order === 'random' ? shuffle(words) : words
  return ordered.slice(0, Number(count)).map((item, index) => {
    const reverse = direction === 'ko-en'
    return {
      number: index + 1,
      definition: Boolean(item.definition),
      prompt: item.definition || (reverse ? item.meaning : item.word),
      answer: (item.definition || reverse) ? item.word : item.meaning,
    }
  })
}

function today() {
  const now = new Date()
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-')
}

function newStudent(id, bookId, source) {
  return {
    id, bookId, name: '', names: source?.names ?? [],
    examDate: source?.examDate ?? today(), questionCount: source?.questionCount ?? '50',
  }
}

function maxQuestions(book, names) {
  return book.limit ?? (book.id === 'middle3' && names.some(name => /^[78]과/.test(name)) ? 120 : Infinity)
}

function countMessage(book, names) {
  const limit = maxQuestions(book, names)
  return Number.isFinite(limit) ? `문항 수는 1~${limit} 사이 정수로 입력해 주세요.` : '문항 수는 1 이상의 정수로 입력해 주세요.'
}

function validCount(value, book, names) {
  const n = Number(value)
  return Number.isInteger(n) && n >= 1 && n <= maxQuestions(book, names)
}

function makeGroup(student, book, direction, order) {
  const words = book.entries.filter(entry => student.names.includes(entry.name)).flatMap(entry => entry.words)
  return {
    studentId: student.id, studentName: student.name.trim(), examDate: student.examDate,
    bookName: book.name, largePrint: Boolean(book.limit),
    summary: getSummary(student.names, book.entries), direction, order,
    questions: makeQuestions(words, student.questionCount, direction, order),
  }
}

function makeDocuments(groups, includeAnswers) {
  const exams = []
  const answers = []

  groups.forEach((group) => {
    splitPages(group.questions).forEach((questions, pageIndex, pages) => {
      const document = {
        ...group,
        questions,
        pageIndex,
        pageCount: pages.length,
      }
      exams.push({ ...document, type: 'exam' })
      if (includeAnswers) answers.push({ ...document, type: 'answer' })
    })
  })

  return [...exams, ...answers].map((document, index, all) => ({
    ...document,
    breakAfter: index < all.length - 1,
  }))
}

function Breadcrumbs({ items }) {
  return (
    <nav className="breadcrumbs" aria-label="현재 위치">
      {items.map((item, index) => (
        <span className="breadcrumb-item" key={`${item.label}-${index}`}>
          {index > 0 && <span className="breadcrumb-separator">/</span>}
          {item.onClick ? (
            <button
              className="breadcrumb-button"
              type="button"
              onClick={item.onClick}
            >
              {item.label}
            </button>
          ) : (
            <span>{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  )
}

function SiteHeader({ title, onHome, onBack }) {
  return (
    <header className="site-header screen-only">
      <div className="site-header-inner">
        <button className="brand-button" type="button" onClick={onHome}>
          <img className="brand-logo" src={`${import.meta.env.BASE_URL}onlyone-logo.webp`} alt="온리원에듀" />
          <span className="brand-name">은평점 5관</span>
        </button>
        <div className="header-location">{title}</div>
        <div className="header-actions">
          {onBack && (
            <button className="header-button" type="button" onClick={onBack}>
              ← 이전
            </button>
          )}
          <button className="header-button" type="button" onClick={onHome}>
            메뉴
          </button>
        </div>
      </div>
    </header>
  )
}

function MenuHome({ onOpen, onOpenAllBooks }) {
  return (
    <section className="home-screen">
      <header className="screen-heading">
        <p className="eyebrow">온리원에듀 은평점 5관</p>
        <h1>메뉴</h1>
      </header>
      <div className="menu-grid">
        <button className="menu-card" type="button" onClick={onOpen}>
          <span className="menu-card-top">
            <span className="menu-icon" aria-hidden="true">V</span>
          </span>
          <span className="menu-card-title">단어 시험지</span>
          <span className="menu-card-bottom">
            <span>수능 필수 단어 · 고난도 VOCA · 중등 교과서</span>
            <span className="arrow">→</span>
          </span>
        </button>
        <button
          className="menu-card"
          type="button"
          onClick={onOpenAllBooks}
        >
          <span className="menu-card-top">
            <span className="menu-icon">+</span>
          </span>
          <span className="menu-card-title">전체 단어장 출력</span>
          <span className="menu-card-bottom">
            <span>단어장 구분 없이 여러 명 시험지 출력</span>
            <span className="arrow">→</span>
          </span>
        </button>
      </div>
    </section>
  )
}

function BookSelectPage({ onHome, onSelect }) {
  return (
    <section>
      <Breadcrumbs
        items={[{ label: '메뉴', onClick: onHome }, { label: '단어 시험지' }]}
      />
      <header className="screen-heading page-heading">
        <p className="eyebrow">단어 시험지</p>
        <h1>단어장 선택</h1>
      </header>
      <div className="book-grid">
        {BOOKS.map((book) => {
          return (
            <button
              className="book-card"
              type="button"
              key={book.id}
              onClick={() => onSelect(book.id)}
            >
              <span className="book-card-top">
                <span className="book-title">{book.name}</span>
              </span>
              <span className="book-stat-line">
                <strong>{countWords(book.entries).toLocaleString('ko-KR')}</strong>
                개 단어 · <strong>{book.entries.length}</strong>개 분류
              </span>
              <span className="book-card-bottom">
                <span>열기</span>
                <span className="arrow">→</span>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

function BookMenu({ book, onHome, onBooks, onOpen }) {
  return (
    <section>
      <Breadcrumbs
        items={[
          { label: '메뉴', onClick: onHome },
          { label: '단어 시험지', onClick: onBooks },
          { label: book.name },
        ]}
      />
      <header className="screen-heading page-heading">
        <p className="eyebrow">{book.name}</p>
        <h1>출제 방식 선택</h1>
      </header>
      <div className="tool-grid">
        <button
          className="tool-card"
          type="button"
          onClick={() => onOpen('single')}
        >
          <span>
            <strong>개인 단어 시험지</strong>
            <span>분류 범위와 문항 수 설정</span>
          </span>
          <span className="tool-arrow">→</span>
        </button>
        <button
          className="tool-card"
          type="button"
          onClick={() => onOpen('batch')}
        >
          <span>
            <strong>여러 명 단어 선택</strong>
            <span>학생별 분류 설정 후 한 번에 인쇄</span>
          </span>
          <span className="tool-arrow">→</span>
        </button>
      </div>
    </section>
  )
}

function SingleExamPage({ book, documents, onChange, onHome, onBooks }) {
  const entries = book.entries
  const [student, setStudent] = useState(() => newStudent(1, book.id))
  const [direction, setDirection] = useState('en-ko')
  const [order, setOrder] = useState('random')
  const [status, setStatus] = useState('')
  const onlyDefinitions = student.names.length > 0 && student.names.every(name => name.endsWith('영영풀이'))

  function clear() {
    onChange([])
    setStatus('')
  }

  function update(patch) {
    setStudent(current => ({ ...current, ...patch }))
    clear()
  }

  function generate() {
    if (!student.names.length) return setStatus('출제할 범위를 선택해 주세요.')
    if (!validCount(student.questionCount, book, student.names)) return setStatus(countMessage(book, student.names))
    const group = makeGroup(student, book, direction, order)
    onChange(makeDocuments([group], true))
    setStatus(`${group.summary} · ${order === 'random' ? '랜덤' : '자료 순서'} · ${group.questions.length}문항 생성 완료`)
  }

  return (
    <section className="view-section">
      <Breadcrumbs
        items={[
          { label: '메뉴', onClick: onHome },
          { label: '단어 시험지', onClick: () => onBooks() },
          { label: book.name, onClick: () => onBooks(book.id) },
          { label: '개인 단어 시험지' },
        ]}
      />
      <header className="page-heading">
        <p className="eyebrow">{book.name}</p>
        <h1>개인 단어 시험지</h1>
      </header>
      <div className="workspace">
        <aside className="card day-card">
          <RangePicker entries={entries} names={student.names} onChange={names => update({ names })} />
          <div className="selection-summary">
            <strong>{student.names.length}개 분류</strong>
            <span>{getWordCount(student.names, entries).toLocaleString('ko-KR')}개 단어</span>
          </div>
        </aside>
        <section className="card settings-card">
          <div className="scope-summary">
            <strong>{getSummary(student.names, entries)}</strong>
          </div>
          <div className="settings-grid">
            <label className="field">
              학생 이름
              <input
                type="text"
                value={student.name}
                onChange={(event) => update({ name: event.target.value })}
                placeholder="이름 입력"
              />
            </label>

            <label className="field">
              시험 날짜
              <input
                type="date"
                value={student.examDate}
                onChange={(event) => update({ examDate: event.target.value })}
              />
            </label>
            <label className="field">
              출제 방향
              <select
                disabled={onlyDefinitions}
                value={onlyDefinitions ? 'definition' : direction}
                onChange={(event) => { setDirection(event.target.value); clear() }}
              >
                {onlyDefinitions && <option value="definition">영영풀이 → 영어 단어</option>}
                <option value="en-ko">영어 → 한국어 뜻</option>
                <option value="ko-en">한국어 뜻 → 영어</option>
              </select>
            </label>
            <label className="field">
              출제 순서
              <select
                value={order}
                onChange={(event) => { setOrder(event.target.value); clear() }}
              >
                <option value="random">랜덤</option>
                <option value="sequential">자료 순서대로</option>
              </select>
            </label>
            <label className="field">
              문항 수 {book.limit && `(최대 ${book.limit})`}
              <input
                type="number"
                min="1"
                max={book.limit}
                value={student.questionCount}
                onChange={(event) => update({ questionCount: event.target.value })}
              />
            </label>
          </div>
          <div className="action-row">
            <button
              className="button button-primary"
              type="button"
              onClick={generate}
            >
              시험지 만들기
            </button>
            <button
              className="button button-secondary"
              type="button"
              disabled={!documents.length}
              onClick={() => window.print()}
            >
              인쇄 / PDF
            </button>
          </div>
          <p className="status-message" role="status">
            {status}
          </p>
        </section>
      </div>
    </section>
  )
}

function BatchExamPage({ fixedBook, documents, onChange, onHome, onBooks }) {
  const bookId = fixedBook?.id ?? BOOKS[0].id
  const [students, setStudents] = useState(() => [newStudent(1, bookId), newStudent(2, bookId)])
  const [nextId, setNextId] = useState(3)
  const [activeId, setActiveId] = useState(null)
  const [direction, setDirection] = useState('en-ko')
  const [order, setOrder] = useState('random')
  const [includeAnswers, setIncludeAnswers] = useState(true)
  const [status, setStatus] = useState('')
  const active = students.find(student => student.id === activeId)
  const activeBook = active && books[active.bookId]
  const title = fixedBook ? '여러 명 단어 선택' : '전체 단어장 출력'

  function clear() {
    onChange([])
    setStatus('')
  }

  function update(id, patch) {
    setStudents(current => current.map(student => student.id === id ? { ...student, ...patch } : student))
    clear()
  }

  function generate() {
    for (const student of students) {
      if (!student.name.trim()) return setStatus('학생 이름을 모두 입력해 주세요.')
      if (!student.names.length) return setStatus(`${student.name} 학생의 출제 범위를 선택해 주세요.`)
      if (!validCount(student.questionCount, books[student.bookId], student.names)) {
        return setStatus(`${student.name} · ${countMessage(books[student.bookId], student.names)}`)
      }
    }
    const groups = students.map(student => makeGroup(student, books[student.bookId], direction, order))
    onChange(makeDocuments(groups, includeAnswers))
    setStatus(`${students.length}명 시험지 생성 완료 · ${order === 'random' ? '랜덤' : '자료 순서'}`)
  }

  return (
    <section className="view-section">
      <Breadcrumbs
        items={[
          { label: '메뉴', onClick: onHome },
          ...(fixedBook ? [{ label: '단어 시험지', onClick: () => onBooks() }, { label: fixedBook.name, onClick: () => onBooks(fixedBook.id) }] : []),
          { label: title },
        ]}
      />
      <header className="page-heading">
        <p className="eyebrow">{fixedBook?.name ?? '온리원에듀 은평점 5관'}</p>
        <h1>{title}</h1>
      </header>
      <p className="all-books-description">
        {fixedBook ? '학생별 출제 범위를 선택해 한 번에 인쇄할 수 있습니다.' : '학생마다 단어장과 출제 범위를 선택해 한 번에 인쇄할 수 있습니다.'}
      </p>
      <section className="card batch-card">
        <div className="batch-toolbar">
          <strong>학생별 시험지 설정</strong>
          <button
            className="mini-button"
            type="button"
            onClick={() => {
              setStudents((current) => [
                ...current,
                newStudent(nextId, current.at(-1).bookId, current.at(-1)),
              ])
              setNextId((current) => current + 1)
              clear()
            }}
          >
            ＋ 학생 추가
          </button>
        </div>
        <div className="student-table-wrap">
          <table className={fixedBook ? 'student-table' : 'student-table all-books-student-table'}>
            <thead>
              <tr>
                <th>학생 이름</th>
                {!fixedBook && <th>단어장</th>}
                <th>시험 날짜</th>
                <th>분류</th>
                <th>문항 수</th>
                <th>삭제</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student, index) => {
                const book = books[student.bookId]
                return (
                  <tr key={student.id}>
                    <td>
                      <input
                        className="student-name-input"
                        value={student.name}
                        placeholder={`학생 ${index + 1}`}
                        onChange={(event) =>
                          update(student.id, { name: event.target.value })
                        }
                      />
                    </td>
                    {!fixedBook && <td>
                      <select
                        aria-label={`학생 ${index + 1} 단어장`}
                        className="student-book-select"
                        value={student.bookId}
                        onChange={(event) =>
                          update(student.id, { bookId: event.target.value, names: [], questionCount: '50' })
                        }
                      >
                        {BOOKS.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.name}
                          </option>
                        ))}
                      </select>
                    </td>}
                    <td>
                      <input
                        className="student-date-input"
                        type="date"
                        aria-label={`학생 ${index + 1} 시험 날짜`}
                        value={student.examDate}
                        onChange={(event) =>
                          update(student.id, { examDate: event.target.value })
                        }
                      />
                    </td>
                    <td>
                      <div className="student-day-cell">
                        <button
                          className="day-picker-button"
                          type="button"
                          
                          onClick={() => setActiveId(student.id)}
                        >
                          <span>
                            {getSummary(student.names, book.entries)}
                          </span>
                          <span aria-hidden="true">⌄</span>
                        </button>
                        <span className="student-day-meta">
                          {getWordCount(student.names, book.entries).toLocaleString(
                            'ko-KR',
                          )}
                          개 단어
                        </span>
                      </div>
                    </td>
                    <td>
                      <input
                        className="question-count-input"
                        type="number"
                        min="1"
                        aria-label={`학생 ${index + 1} 문항 수`}
                        max={book.limit}
                        value={student.questionCount}
                        onChange={(event) =>
                          update(student.id, {
                            questionCount: event.target.value,
                          })
                        }
                      />
                    </td>
                    <td className="remove-cell">
                      <button
                        className="remove-button"
                        type="button"
                        aria-label={`${student.name || `학생 ${index + 1}`} 삭제`}
                        disabled={students.length <= 1}
                        onClick={() => {
                          setStudents((current) =>
                            current.filter((item) => item.id !== student.id),
                          )
                          clear()
                        }}
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="settings-grid batch-settings-grid">
          <label className="field">
            출제 방향
            <select
              value={direction}
              onChange={(event) => {
                setDirection(event.target.value)
                clear()
              }}
            >
              <option value="en-ko">영어 → 한국어 뜻</option>
              <option value="ko-en">한국어 뜻 → 영어</option>
            </select>
          </label>
          <label className="field">
            출제 순서
            <select
              value={order}
              onChange={(event) => {
                setOrder(event.target.value)
                clear()
              }}
            >
              <option value="random">랜덤</option>
              <option value="sequential">자료 순서대로</option>
            </select>
          </label>
          <label className="answer-toggle">
            <input
              type="checkbox"
              checked={includeAnswers}
              onChange={(event) => {
                setIncludeAnswers(event.target.checked)
                clear()
              }}
            />
            정답지 포함
          </label>
        </div>
        <div className="action-row">
          <button
            className="button button-primary"
            type="button"
            onClick={generate}
          >
            전체 시험지 만들기
          </button>
          <button
            className="button button-secondary"
            type="button"
            disabled={!documents.length}
            onClick={() => window.print()}
          >
            한 번에 인쇄 / PDF
          </button>
        </div>
        <p className="status-message" role="status">
          {status}
        </p>
      </section>
      {active && activeBook && (
        <SelectionDialog
          key={`${active.id}-${active.bookId}`}
          entries={activeBook.entries}
          student={active}
          onClose={() => setActiveId(null)}
          onApply={(names) => {
            update(active.id, { names })
            setActiveId(null)
          }}
        />
      )}
    </section>
  )
}

function SelectionDialog({ entries, student, onClose, onApply }) {
  const [selected, setSelected] = useState(student.names)
  return (
    <div
      className="dialog-backdrop"
      onKeyDown={event => { if (event.key === 'Escape') onClose() }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="day-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="selection-dialog-title"
      >
        <header className="dialog-header">
          <div>
            <h2 id="selection-dialog-title">학생 분류 선택</h2>
            <p>{student.name.trim() || '학생 이름 미입력'}</p>
          </div>
          <button
            autoFocus
            className="dialog-close"
            type="button"
            onClick={onClose}
            aria-label="닫기"
          >
            ×
          </button>
        </header>

        <RangePicker entries={entries} names={selected} onChange={setSelected} />

        <footer className="dialog-footer">
          <span>
            {selected.length}개 분류 ·{' '}
            {getWordCount(selected, entries).toLocaleString('ko-KR')}개
            단어
          </span>
          <div className="dialog-actions">
            <button
              className="button button-secondary"
              type="button"
              onClick={onClose}
            >
              취소
            </button>
            <button
              className="button button-primary"
              type="button"
              onClick={() => onApply(getOrderedNames(selected, entries))}
            >
              적용
            </button>
          </div>
        </footer>
      </section>
    </div>
  )
}

export default function App() {
  const [view, setView] = useState('home')
  const [book, setBook] = useState(BOOKS[0])
  const [documents, setDocuments] = useState([])

  function navigate(next) {
    setDocuments([])
    setView(next)
    window.scrollTo(0, 0)
  }

  function openBook(id) {
    if (!id) return navigate('books')
    setBook(books[id])
    navigate('menu')
  }

  const home = () => navigate('home')
  const parent = { books: 'home', menu: 'books', single: 'menu', batch: 'menu', allBatch: 'home' }
  const shared = { documents, onChange: setDocuments, onHome: home, onBooks: openBook }
  return (
    <div className="app">
      <SiteHeader title={{ home: '메뉴', books: '단어 시험지', allBatch: '전체 단어장 출력' }[view] ?? book.name}
        onHome={home} onBack={parent[view] ? () => navigate(parent[view]) : null} />
      <main className="app-main">
        {view === 'home' && <MenuHome onOpen={() => navigate('books')} onOpenAllBooks={() => navigate('allBatch')} />}
        {view === 'books' && <BookSelectPage onHome={home} onSelect={openBook} />}
        {view === 'menu' && <BookMenu book={book} onHome={home} onBooks={() => navigate('books')} onOpen={navigate} />}
        {view === 'single' && <SingleExamPage book={book} {...shared} />}
        {(view === 'batch' || view === 'allBatch') && <BatchExamPage key={view} fixedBook={view === 'batch' ? book : null} {...shared} />}
      </main>
      {documents.length > 0 && <section className="print-area" aria-label="시험지 미리보기">
        {documents.map(doc => <ExamPaper key={`${doc.studentId}-${doc.type}-${doc.pageIndex}`} document={doc} />)}
      </section>}
    </div>
  )
}
