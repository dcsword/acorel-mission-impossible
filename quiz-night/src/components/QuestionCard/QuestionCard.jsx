import './QuestionCard.css';

const LETTERS = ['A', 'B', 'C'];

export default function QuestionCard({ question, selectedAnswer, revealMode, onSelect }) {
  const correctIdx = question.a;

  function getButtonClass(i) {
    let cls = 'answer-btn';
    if (revealMode) {
      cls += ' disabled';
      if (i === correctIdx) {
        cls += ' correct';
      } else if (i === selectedAnswer && selectedAnswer !== correctIdx) {
        cls += ' wrong';
      } else {
        cls += ' dimmed';
      }
    } else if (i === selectedAnswer) {
      cls += ' selected';
    }
    return cls;
  }

  return (
    <div className="question-card">
      <div className="question-text">{question.q}</div>
      <div className="answers">
        {question.o.map((option, i) => (
          <button
            key={i}
            className={getButtonClass(i)}
            onClick={() => !revealMode && onSelect(i)}
          >
            <span className="letter">{LETTERS[i]}</span>
            <span>{option}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
