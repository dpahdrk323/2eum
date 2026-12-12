import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react'
const { copy, perfumes } = window.fragranceQuizContent
const { questions } = copy
import type { TypeCode } from './types'

function App() {
  const [step, setStep] = useState(-1)
  const [answers, setAnswers] = useState<number[]>(Array(questions.length).fill(0))
  const [remainingSeconds, setRemainingSeconds] = useState(copy.result.returnAfterSeconds)
  const [choiceOpen, setChoiceOpen] = useState(false)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [cameraMessage, setCameraMessage] = useState('카메라가 준비되면 촬영 버튼을 눌러주세요.')
  const [countdown, setCountdown] = useState<number | null>(null)
  const [brightness, setBrightness] = useState(0)
  const [contrast, setContrast] = useState(0)
  const [ditherMode, setDitherMode] = useState<'atkinson' | 'floyd-steinberg'>('atkinson')
  const [photoCanvas, setPhotoCanvas] = useState<HTMLCanvasElement | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [receiptPreview, setReceiptPreview] = useState('')
  const [printing, setPrinting] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rawPhotoRef = useRef<HTMLCanvasElement | null>(null)
  const receiptCanvasRef = useRef<HTMLCanvasElement>(null)
  const printTimerRef = useRef<number | null>(null)
  const countdownRunRef = useRef(false)
  const done = step === 8
  const pauseReturnTimer = choiceOpen || cameraOpen || previewOpen || printing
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
  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
  }
  const restart = () => {
    stopCamera()
    setAnswers(Array(questions.length).fill(0)); setStep(-1)
    setChoiceOpen(false); setCameraOpen(false); setPreviewOpen(false); setPrinting(false)
    setPhotoCanvas(null); setReceiptPreview(''); setCountdown(null); countdownRunRef.current = false
  }
  useEffect(() => {
    if (!done || pauseReturnTimer) { if (!done) setRemainingSeconds(copy.result.returnAfterSeconds); return }
    const deadline = Date.now() + copy.result.returnAfterSeconds * 1000
    const update = () => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setRemainingSeconds(remaining)
      if (remaining === 0) { setAnswers(Array(questions.length).fill(0)); setStep(-1) }
    }
    update()
    const timer = window.setInterval(update, 250)
    return () => window.clearInterval(timer)
  }, [done, pauseReturnTimer])

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) videoRef.current.srcObject = streamRef.current
  }, [cameraOpen, cameraMessage])

  useEffect(() => {
    const finishPrint = () => {
      if (printTimerRef.current !== null) window.clearTimeout(printTimerRef.current)
      printTimerRef.current = null
      restart()
    }
    window.addEventListener('afterprint', finishPrint)
    return () => {
      window.removeEventListener('afterprint', finishPrint)
      if (printTimerRef.current !== null) window.clearTimeout(printTimerRef.current)
      stopCamera()
    }
  }, [])

  const makeReceipt = (photo: HTMLCanvasElement | null) => {
    const canvas = drawReceipt(perfume, photo)
    if (receiptCanvasRef.current) {
      receiptCanvasRef.current.width = canvas.width
      receiptCanvasRef.current.height = canvas.height
      receiptCanvasRef.current.getContext('2d')?.drawImage(canvas, 0, 0)
    }
    const image = canvas.toDataURL('image/png')
    setReceiptPreview(image)
    return image
  }
  const queuePrint = () => {
    setPrinting(true)
    setChoiceOpen(false); setCameraOpen(false); setPreviewOpen(false)
    if (printTimerRef.current !== null) window.clearTimeout(printTimerRef.current)
    printTimerRef.current = window.setTimeout(() => restart(), 30000)
    window.requestAnimationFrame(() => window.print())
  }
  const printResultOnly = () => { setPhotoCanvas(null); makeReceipt(null); queuePrint() }
  const openPreview = () => { makeReceipt(photoCanvas); setPreviewOpen(true) }
  const openCamera = async () => {
    setChoiceOpen(false); setCameraError(''); setCameraMessage('카메라 권한을 확인하고 있습니다…')
    setCameraOpen(true)
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('이 브라우저에서 카메라를 사용할 수 없습니다. HTTPS 또는 localhost에서 열어주세요.')
      return
    }
    try {
      stopCamera()
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      setCameraMessage('미리보기는 거울처럼 좌우 반전되어 표시됩니다.')
    } catch (error) {
      setCameraError(error instanceof Error ? error.message : '카메라를 열지 못했습니다.')
    }
  }
  const captureAndPrint = async () => {
    const video = videoRef.current
    if (!video?.videoWidth || !streamRef.current || countdownRunRef.current) return
    countdownRunRef.current = true
    try {
      for (let n = 3; n > 0; n--) {
        setCountdown(n)
        await new Promise((resolve) => window.setTimeout(resolve, 1000))
        if (!streamRef.current) return
      }
      const raw = document.createElement('canvas')
      raw.width = 512
      raw.height = Math.max(1, Math.round(raw.width * video.videoHeight / video.videoWidth))
      const rawContext = raw.getContext('2d', { willReadFrequently: true })
      if (!rawContext) throw new Error('사진 캔버스를 만들 수 없습니다.')
      rawContext.save(); rawContext.translate(raw.width, 0); rawContext.scale(-1, 1)
      rawContext.drawImage(video, 0, 0, raw.width, raw.height); rawContext.restore()
      rawPhotoRef.current = raw
      const photo = ditherPhoto(raw, brightness, contrast, ditherMode)
      setPhotoCanvas(photo)
      stopCamera(); setCameraOpen(false); setCountdown(null); countdownRunRef.current = false
      makeReceipt(photo)
      queuePrint()
    } catch (error) {
      setCameraError(error instanceof Error ? error.message : '사진을 처리하지 못했습니다.')
      setCountdown(null); countdownRunRef.current = false
    }
  }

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
                <button className="print-receipt-btn" onClick={() => setChoiceOpen(true)}>결과 및 포토 영수증 출력하기 <ArrowRight size={15}/></button>
                <button className="preview-receipt-btn" onClick={openPreview}>영수증 미리보기 / 저장</button>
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
    {choiceOpen && <div className="booth-overlay" role="presentation"><section className="booth-dialog choice-dialog" role="dialog" aria-modal="true" aria-labelledby="choice-title">
      <div className="booth-eyebrow mono">AROMA:MOOD · RECEIPT</div><h2 id="choice-title">결과지와 함께 영수증 사진을 촬영할까요?</h2><p>촬영한 사진은 결과 영수증에 함께 인쇄됩니다.</p>
      <div className="choice-actions"><button className="booth-button secondary" onClick={printResultOnly}>아니오 / 결과만 출력하기</button><button className="booth-button primary" onClick={openCamera}>네 / 사진과 함께 출력하기 <ArrowRight size={15}/></button></div>
      <button className="booth-close" onClick={() => setChoiceOpen(false)}>닫기</button>
    </section></div>}
    {cameraOpen && <div className="booth-overlay" role="presentation"><section className="booth-dialog camera-dialog" role="dialog" aria-modal="true" aria-labelledby="camera-title">
      <div className="booth-eyebrow mono">PHOTO BOOTH · 80 MM</div><h2 id="camera-title">향기와 오늘의 모습을 남겨요.</h2>
      <div className="camera-preview"><video ref={videoRef} autoPlay playsInline muted/><div className={`camera-countdown ${countdown !== null ? 'visible' : ''}`}>{countdown}</div>{!streamRef.current && <div className="camera-placeholder">웹캠 미리보기</div>}</div>
      <p className="camera-message">{cameraError || cameraMessage}</p>
      <div className="image-controls"><label>밝기 <input type="range" min="-60" max="60" value={brightness} onChange={(e) => setBrightness(+e.target.value)}/></label><label>대비 <input type="range" min="-60" max="80" value={contrast} onChange={(e) => setContrast(+e.target.value)}/></label><label>디더 <select value={ditherMode} onChange={(e) => setDitherMode(e.target.value as 'atkinson' | 'floyd-steinberg')}><option value="atkinson">Atkinson</option><option value="floyd-steinberg">Floyd–Steinberg</option></select></label></div>
      <div className="camera-actions"><button className="booth-button secondary" onClick={() => { stopCamera(); setCameraOpen(false); setCountdown(null); countdownRunRef.current = false }}>취소</button><button className="booth-button primary" onClick={captureAndPrint} disabled={!streamRef.current || countdown !== null}>3초 후 촬영 · 인쇄</button></div>
    </section></div>}
    {previewOpen && <div className="booth-overlay" role="presentation"><section className="booth-dialog preview-dialog" role="dialog" aria-modal="true" aria-labelledby="preview-title">
      <div className="booth-eyebrow mono">PRINT PREVIEW · 576 PX</div><h2 id="preview-title">80mm 영수증 미리보기</h2><div className="receipt-preview-frame"><img src={receiptPreview} alt="합성된 80mm 영수증 미리보기"/></div>
      <div className="camera-actions"><button className="booth-button secondary" onClick={() => setPreviewOpen(false)}>닫기</button><a className="booth-button secondary download-button" href={receiptPreview} download="aroma-mood-receipt.png">PNG 저장</a><button className="booth-button primary" onClick={queuePrint}>인쇄하기</button></div>
    </section></div>}
    <div className="print-only"><canvas ref={receiptCanvasRef}/></div>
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

function ditherPhoto(source: HTMLCanvasElement, brightness: number, contrast: number, mode: 'atkinson' | 'floyd-steinberg') {
  const width = source.width
  const height = source.height
  const sourceData = source.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, width, height).data
  const gray = new Float32Array(width * height)
  const factor = (259 * (contrast + 255)) / (255 * (259 - contrast))
  for (let i = 0, p = 0; i < sourceData.length; i += 4, p++) {
    const luminance = .299 * sourceData[i] + .587 * sourceData[i + 1] + .114 * sourceData[i + 2]
    gray[p] = Math.max(0, Math.min(255, factor * (luminance - 128) + 128 + brightness))
  }
  const pixels = new Uint8ClampedArray(width * height * 4)
  const atkinson = [[1,0,1/8],[2,0,1/8],[-1,1,1/8],[0,1,1/8],[1,1,1/8],[0,2,1/8]]
  const floyd = [[1,0,7/16],[-1,1,3/16],[0,1,5/16],[1,1,1/16]]
  const offsets = mode === 'atkinson' ? atkinson : floyd
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x
    const old = gray[i]
    const next = old < 128 ? 0 : 255
    const p = i * 4
    pixels[p] = pixels[p + 1] = pixels[p + 2] = next; pixels[p + 3] = 255
    const error = old - next
    for (const [dx, dy, share] of offsets) {
      const xx = x + dx, yy = y + dy
      if (xx >= 0 && xx < width && yy >= 0 && yy < height) gray[yy * width + xx] += error * share
    }
  }
  const output = document.createElement('canvas')
  output.width = width; output.height = height
  output.getContext('2d')!.putImageData(new ImageData(pixels, width, height), 0, 0)
  return output
}

function wrapCanvasText(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (context.measureText(candidate).width <= maxWidth || !line) line = candidate
    else { lines.push(line); line = word }
  }
  if (line) lines.push(line)
  return lines
}

function drawReceipt(perfume: (typeof window.fragranceQuizContent.perfumes)[TypeCode], photo: HTMLCanvasElement | null) {
  const width = 576, inset = 38, textWidth = width - inset * 2
  const probe = document.createElement('canvas').getContext('2d')!
  probe.font = '20px "BusanDandiMyeongjo", "Paperlogy", sans-serif'
  const descriptionLines = wrapCanvasText(probe, perfume.description, textWidth)
  const noteLines = perfume.notes.map((note, i) => wrapCanvasText(probe, `${window.fragranceQuizContent.copy.fragrance.noteLabels[i]}  ·  ${note}`, textWidth))
  const photoScale = photo ? Math.min((width - inset * 2) / photo.width, 620 / photo.height) : 0
  const photoWidth = photo ? Math.round(photo.width * photoScale) : 0
  const photoHeight = photo ? Math.round(photo.height * photoScale) : 0
  const descriptionGap = 17
  const noteLineHeight = 28
  const noteItemGap = 6
  const height = 510 + photoHeight + noteLines.reduce((sum, lines) => sum + lines.length * noteLineHeight + noteItemGap, 0) + descriptionGap + descriptionLines.length * 29
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, width, height); ctx.fillStyle = '#161715'; ctx.textAlign = 'center'
  let y = 48
  ctx.font = '700 27px "DM Sans", sans-serif'; ctx.fillText('AROMA:MOOD', width / 2, y)
  y += 34; ctx.font = '16px "DM Sans", sans-serif'; ctx.fillText('PERSONAL SCENT RECEIPT', width / 2, y)
  y += 22; drawRule(ctx, y); y += 28
  if (photo) { ctx.drawImage(photo, (width - photoWidth) / 2, y, photoWidth, photoHeight); y += photoHeight + 30; drawRule(ctx, y); y += 28 }
  ctx.font = '16px "DM Sans", sans-serif'; ctx.fillText('YOUR MATCH', width / 2, y); y += 44
  ctx.font = '700 26px "DM Sans", sans-serif'; ctx.fillText(perfume.name, width / 2, y); y += 30
  ctx.font = '22px "BusanDandiMyeongjo", "Paperlogy", sans-serif'; ctx.fillText(perfume.koreanName, width / 2, y); y += 30
  ctx.font = '16px "DM Sans", sans-serif'; ctx.fillStyle = '#555'; ctx.fillText(perfume.family, width / 2, y); y += 26
  drawRule(ctx, y); y += 42
  ctx.textAlign = 'left'; ctx.font = '22px "BusanDandiMyeongjo", "Paperlogy", sans-serif'
  for (const lines of noteLines) { for (const line of lines) { ctx.fillText(line, inset, y); y += noteLineHeight } y += noteItemGap }
  y += descriptionGap; ctx.font = '19px "BusanDandiMyeongjo", "Paperlogy", sans-serif'
  for (const line of descriptionLines) { ctx.fillText(line, inset, y); y += 29 }
  y += 14; drawRule(ctx, y); y += 30
  ctx.textAlign = 'center'; ctx.font = '16px "DM Sans", "BusanDandiMyeongjo", sans-serif'; ctx.fillText(new Intl.DateTimeFormat('ko-KR', {dateStyle:'long', timeStyle:'short'}).format(new Date()), width / 2, y)
  y += 28; ctx.font = '18px "BusanDandiMyeongjo", sans-serif'; ctx.fillText('전시 공간에서 Aroma:Mood를 만나보세요.', width / 2, y)
  y += 28; ctx.font = '13px "DM Sans", sans-serif'; ctx.fillText('THANK YOU · TAKE A MOMENT WITH YOU', width / 2, y)
  return canvas
}

function drawRule(ctx: CanvasRenderingContext2D, y: number) {
  ctx.save(); ctx.strokeStyle = '#20211e'; ctx.lineWidth = 1; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(34, y); ctx.lineTo(542, y); ctx.stroke(); ctx.restore()
}



