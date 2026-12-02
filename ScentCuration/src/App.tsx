import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react'
const { copy, perfumes } = window.fragranceQuizContent
const { questions } = copy
import type { TypeCode } from './types'

function App() {
  const [step, setStep] = useState(-1)
  const [answers, setAnswers] = useState<number[]>(Array(questions.length).fill(0))
  const [remainingSeconds, setRemainingSeconds] = useState(copy.result.returnAfterSeconds)
  const done = step === 8
  const result = useMemo(() => {
    const one = answers.slice(0, 4).reduce((a, b) => a + b, 0)
    const two = answers.slice(4).reduce((a, b) => a + b, 0)
    const b = Math.round(((one - 4) / 16) * 100)
    const y = Math.round(((two - 4) / 16) * 100)
    const code = `${100 - b >= 50 ? 'A' : 'B'}${100 - y >= 50 ? 'X' : 'Y'}` as TypeCode
    return { code, a: 100 - b, b, x: 100 - y, y }
  }, [answers])
  const perfume = perfumes[result.code]
  const answer = (value: number) => {
    const next = [...answers]; next[step] = value; setAnswers(next)
  }
  const restart = () => { setAnswers(Array(questions.length).fill(0)); setStep(-1) }
  useEffect(() => {
    if (!done) { setRemainingSeconds(copy.result.returnAfterSeconds); return }
    const deadline = Date.now() + copy.result.returnAfterSeconds * 1000
    const update = () => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setRemainingSeconds(remaining)
      if (remaining === 0) { setAnswers(Array(questions.length).fill(0)); setStep(-1) }
    }
    update()
    const timer = window.setInterval(update, 250)
    return () => window.clearInterval(timer)
  }, [done])

  return <main className="shell">
    <section className="site">
      <div className={`content ${done ? 'result-view' : 'quiz-view'}`}>
        <section className="main-panel">
          <div className="main-copy">
            {step === -1 ? <>
              <div className="eyebrow"><span className="eyebrow-dot"/> {copy.intro.eyebrow} <span className="mono">No. 01</span></div>
              <h1>{copy.intro.titleLine1}<br/>{copy.intro.titleLine2} <em>{copy.intro.titleEmphasis}</em></h1>
              <p className="intro-desc">{copy.intro.descriptionLine1}<br/>{copy.intro.descriptionLine2}</p>
              <button className="primary-btn" onClick={() => setStep(0)}><span>{copy.intro.startButton}</span><ArrowRight size={17}/></button>
              <div className="intro-foot mono"><span>{copy.intro.testSummary}</span><span>{copy.intro.duration} <ArrowDown size={12}/></span></div>
            </> : done ? <>
              <div className="eyebrow"><span className="eyebrow-dot"/> {copy.result.eyebrow}</div>
              <div className="result-head"><div><h1 className="result-title">{copy.result.titleLine1}<br/><em>{copy.result.titleEmphasis}</em></h1></div><p className="result-desc">{copy.result.descriptionLine1}<br/>{copy.result.descriptionLine2}</p></div>
              <div className="score-card"><div className="score-head"><span>{copy.result.spectrumTitle}</span><span className="mono">{copy.result.axisSummary}</span></div><QuadrantGraph aScore={result.a} bScore={result.b} xScore={result.x} yScore={result.y} code={result.code}/></div>
              <div className="result-actions">
                <button className="restart-btn" onClick={restart}><RotateCcw size={14}/> {copy.result.restart}</button>
                <p className="return-note">{copy.result.returnNotice}</p>
                <div className="return-timer" aria-label={`${copy.result.timerAriaLabel} ${remainingSeconds}초`}>
                  <div className="timer-track"><span style={{width:`${(remainingSeconds/60)*100}%`}}/></div>
                  <time className="timer-value mono">{String(Math.floor(remainingSeconds/60)).padStart(2,'0')}:{String(remainingSeconds%60).padStart(2,'0')}</time>
                </div>
              </div>
            </> : <>
              <div className="eyebrow"><span className="eyebrow-dot"/> {copy.question.eyebrow} <span className="mono">No. 01</span></div>
              <div className="question-meta mono"><span>{copy.question.numberLabel} {String(step + 1).padStart(2, '0')}</span><span>{String(step + 1).padStart(2, '0')} <b>/</b> {String(copy.question.total).padStart(2, '0')}</span></div>
              <div className="progress-track"><span style={{ width: `${((step + 1) / copy.question.total) * 100}%` }}/></div>
              <h2 className="question-title">{questions[step].text}</h2>
              <div className="scale-labels"><span>{questions[step].left}</span><span>{copy.question.neutral}</span><span>{questions[step].right}</span></div>
              <div className="scale" role="radiogroup" aria-label={copy.question.scaleAriaLabel}>{[1,2,3,4,5].map((n) => <button key={n} role="radio" aria-checked={answers[step] === n} aria-label={`${n}점`} className={`scale-point ${answers[step] === n ? 'selected' : ''} ${n === 3 ? 'neutral' : ''}`} onClick={() => answer(n)}>{n}</button>)}</div>
              <div className="question-nav"><button className="back-btn" onClick={() => setStep(step - 1)} disabled={step === 0}><ArrowLeft size={15}/> {copy.question.previous}</button><span className="mono">{String(step + 1).padStart(2, '0')} / {String(copy.question.total).padStart(2, '0')}</span><button className="next-btn" onClick={() => setStep(step + 1)} disabled={!answers[step]}>{step === questions.length - 1 ? copy.question.showResults : copy.question.next} <ArrowRight size={15}/></button></div>
            </>}
          </div>
        </section>
        {done && <aside className="visual-panel">
          <div className="visual-image" aria-label={copy.fragrance.imageAlt} style={{backgroundImage: `url('${perfume.image}')`}}>
            <div className="image-overlay"/>
          </div>
          <div className="visual-caption"><div className="caption-top mono"><span>{copy.fragrance.matchLabel}</span><span>{copy.fragrance.brandLabel}</span></div><div className="perfume-name">{perfume.name}</div><div className="perfume-sub">{perfume.koreanName} <span>·</span> {perfume.family}</div><div className="notes-list">{perfume.notes.map((note, i) => <span key={note}>{copy.fragrance.noteLabels[i]}&nbsp;&nbsp; {note}</span>)}</div><p className="perfume-description">{perfume.description}</p></div>
        </aside>}
      </div>
    </section>
  </main>
}
function QuadrantGraph({aScore,bScore,xScore,yScore,code}:{aScore:number;bScore:number;xScore:number;yScore:number;code:TypeCode}) {
  const x = 42 + (bScore / 100) * 336
  const y = 28 + (yScore / 100) * 228
  return <div className="quadrant-graph">
    <svg viewBox="0 0 420 302" role="img" aria-label={`향 취향 사분면: A ${aScore}%, B ${bScore}%, X ${xScore}%, Y ${yScore}%, 결과 ${code}`}>
      <text className="quad-axis" x="210" y="16" textAnchor="middle">X · {xScore}%</text>
      <rect className="quad-field" x="42" y="28" width="336" height="228" rx="2"/>
      <line className="quad-cross" x1="210" y1="28" x2="210" y2="256"/>
      <line className="quad-cross" x1="42" y1="142" x2="378" y2="142"/>
      <text className="quad-type" x="60" y="51">AX</text><text className="quad-type" x="360" y="51" textAnchor="end">BX</text>
      <text className="quad-type" x="60" y="240">AY</text><text className="quad-type" x="360" y="240" textAnchor="end">BY</text>
      <circle className="quad-point-halo" cx={x} cy={y} r="13"/><circle className="quad-point" cx={x} cy={y} r="6"/>
      <text className="quad-axis" x="210" y="286" textAnchor="middle">Y · {yScore}%</text>
      <text className="quad-axis" x="14" y="146" textAnchor="middle">A · {aScore}%</text>
      <text className="quad-axis" x="406" y="146" textAnchor="middle">B · {bScore}%</text>
    </svg>
    <div className="quadrant-result mono">{window.fragranceQuizContent.copy.result.typeLabel} <strong>{code}</strong></div>
  </div>
}
export default App



