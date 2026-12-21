import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react'
import ReceiptPrinterEncoder from '@point-of-sale/receipt-printer-encoder'
import aromaMoodLogo from './assets/aroma-mood-logo.svg'
import ieumLogo from './assets/ieum-logo.png'
import type { TypeCode } from './types'

const { copy, perfumes } = window.fragranceQuizContent
const { questions } = copy

const QUIZ_IDLE_SECONDS = 90
const QUIZ_WARN_REMAINING_SECONDS = 30
const RESULT_IDLE_SECONDS = copy.result.returnAfterSeconds > 0 ? copy.result.returnAfterSeconds : 120
const RECEIPT_FOOTER_MESSAGE = '<동상이몽> 전시의 여운을 아로마무드의 향기로 이어가 보세요.'
const TEST_LOG_STORAGE_KEY = 'scentCuration_testLogs_v1'
const PRINT_CONFIG_STORAGE_KEY = 'scentCuration_printConfig_v11'

type DitherMode = 'jarvis' | 'atkinson' | 'floydsteinberg' | 'bayer' | 'threshold' | 'grayscale'
type PhotoAspect = '1:1' | '4:3' | '3:4' | '16:9' | 'original'

type PrintConfig = {
  photoAspect: PhotoAspect
  textThreshold: number
  logoThreshold: number
  brightness: number
  gamma: number
  shadowFloor: number
  contrast: number
  claheClip: number
  sharpen: number
  contour: number
  ditherMode: DitherMode
  printerTarget: string
  baudRate: number
  inset: number
  offsetX: number
  topMargin: number
  bottomMargin: number
  feedBeforeCut: number
  fontScale: number
}

const DEFAULT_PRINT_CONFIG: PrintConfig = {
  photoAspect: '1:1',
  textThreshold: 140,
  logoThreshold: 210,
  brightness: 0,
  gamma: 2.4,
  shadowFloor: 85,
  contrast: 6,
  claheClip: 0.5,
  sharpen: 1.4,
  contour: 0.35,
  ditherMode: 'floydsteinberg',
  printerTarget: 'CPP-1000 Series',
  baudRate: 19200,
  inset: 6,
  offsetX: 6,
  topMargin: 0,
  bottomMargin: 8,
  feedBeforeCut: 3,
  fontScale: 0.95,
}

const VALID_DITHER_MODES: readonly DitherMode[] = [
  'jarvis',
  'atkinson',
  'floydsteinberg',
  'bayer',
  'threshold',
  'grayscale',
]

const VALID_PHOTO_ASPECTS: readonly PhotoAspect[] = ['1:1', '4:3', '3:4', '16:9', 'original']

function getAspectRatioValue(aspect: PhotoAspect): number | null {
  if (aspect === '1:1') return 1
  if (aspect === '4:3') return 4 / 3
  if (aspect === '3:4') return 3 / 4
  if (aspect === '16:9') return 16 / 9
  return null
}

function normalizePrintConfig(raw: Partial<PrintConfig> | null | undefined): PrintConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_PRINT_CONFIG
  const mode =
    typeof raw.ditherMode === 'string' && (VALID_DITHER_MODES as readonly string[]).includes(raw.ditherMode)
      ? (raw.ditherMode as DitherMode)
      : DEFAULT_PRINT_CONFIG.ditherMode
  const photoAspect =
    typeof raw.photoAspect === 'string' && (VALID_PHOTO_ASPECTS as readonly string[]).includes(raw.photoAspect)
      ? (raw.photoAspect as PhotoAspect)
      : DEFAULT_PRINT_CONFIG.photoAspect
  return {
    photoAspect,
    textThreshold: typeof raw.textThreshold === 'number' ? raw.textThreshold : DEFAULT_PRINT_CONFIG.textThreshold,
    logoThreshold: typeof raw.logoThreshold === 'number' ? raw.logoThreshold : DEFAULT_PRINT_CONFIG.logoThreshold,
    brightness: typeof raw.brightness === 'number' ? raw.brightness : DEFAULT_PRINT_CONFIG.brightness,
    gamma: typeof raw.gamma === 'number' ? raw.gamma : DEFAULT_PRINT_CONFIG.gamma,
    shadowFloor: typeof raw.shadowFloor === 'number' ? raw.shadowFloor : DEFAULT_PRINT_CONFIG.shadowFloor,
    contrast: typeof raw.contrast === 'number' ? raw.contrast : DEFAULT_PRINT_CONFIG.contrast,
    claheClip: typeof raw.claheClip === 'number' ? raw.claheClip : DEFAULT_PRINT_CONFIG.claheClip,
    sharpen: typeof raw.sharpen === 'number' ? raw.sharpen : DEFAULT_PRINT_CONFIG.sharpen,
    contour: typeof raw.contour === 'number' ? raw.contour : DEFAULT_PRINT_CONFIG.contour,
    ditherMode: mode,
    printerTarget:
      typeof raw.printerTarget === 'string' && raw.printerTarget.trim()
        ? raw.printerTarget.trim()
        : DEFAULT_PRINT_CONFIG.printerTarget,
    baudRate: typeof raw.baudRate === 'number' && raw.baudRate > 0 ? raw.baudRate : DEFAULT_PRINT_CONFIG.baudRate,
    inset: typeof raw.inset === 'number' ? raw.inset : DEFAULT_PRINT_CONFIG.inset,
    offsetX: typeof raw.offsetX === 'number' ? raw.offsetX : DEFAULT_PRINT_CONFIG.offsetX,
    topMargin: typeof raw.topMargin === 'number' ? raw.topMargin : DEFAULT_PRINT_CONFIG.topMargin,
    bottomMargin: typeof raw.bottomMargin === 'number' ? raw.bottomMargin : DEFAULT_PRINT_CONFIG.bottomMargin,
    feedBeforeCut: typeof raw.feedBeforeCut === 'number' ? raw.feedBeforeCut : DEFAULT_PRINT_CONFIG.feedBeforeCut,
    fontScale: typeof raw.fontScale === 'number' ? raw.fontScale : DEFAULT_PRINT_CONFIG.fontScale,
  }
}

type TestLogEntry = {
  id: string
  date: string
  time: string
  timestamp: string
  typeCode: TypeCode
  perfumeName: string
  printed: boolean
}

function getLocalDateParts(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    time: `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
    timestamp: now.toISOString(),
  }
}

function appendTestLog(typeCode: TypeCode, perfumeName: string): string | null {
  try {
    const raw = window.localStorage.getItem(TEST_LOG_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    const list: TestLogEntry[] = Array.isArray(parsed) ? parsed : []
    const { date, time, timestamp } = getLocalDateParts()
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const entry: TestLogEntry = { id, date, time, timestamp, typeCode, perfumeName, printed: false }
    list.push(entry)
    window.localStorage.setItem(TEST_LOG_STORAGE_KEY, JSON.stringify(list))
    void window
      .fetch('/api/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      })
      .catch(() => {})
    return id
  } catch {
    return null
  }
}

function markTestLogPrinted(logId: string | null) {
  if (!logId) return
  try {
    const raw = window.localStorage.getItem(TEST_LOG_STORAGE_KEY)
    if (!raw) return
    const list: TestLogEntry[] = JSON.parse(raw)
    if (!Array.isArray(list)) return
    const target = list.find((item) => item.id === logId)
    if (target && !target.printed) {
      target.printed = true
      window.localStorage.setItem(TEST_LOG_STORAGE_KEY, JSON.stringify(list))
      void window
        .fetch('/api/logs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: logId, printed: true }),
        })
        .catch(() => {})
    }
  } catch {
    // Ignore storage errors in restricted browser contexts.
  }
}

function formatClock(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds)
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`
}

function App() {
  const [step, setStep] = useState(-1)
  const [quizTimerResetKey, setQuizTimerResetKey] = useState(0)
  const [answers, setAnswers] = useState<number[]>(Array(questions.length).fill(0))
  const [quizRemainingMs, setQuizRemainingMs] = useState(QUIZ_IDLE_SECONDS * 1000)
  const [remainingMs, setRemainingMs] = useState(RESULT_IDLE_SECONDS * 1000)
  const [resultActivityTick, setResultActivityTick] = useState(0)
  const [choiceOpen, setChoiceOpen] = useState(false)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [cameraMessage, setCameraMessage] = useState('카메라가 준비되면 촬영 버튼을 눌러주세요.')
  const [countdown, setCountdown] = useState<number | null>(null)
  const [photoAspect, setPhotoAspect] = useState<PhotoAspect>(DEFAULT_PRINT_CONFIG.photoAspect)
  const printConfigRef = useRef<PrintConfig>(DEFAULT_PRINT_CONFIG)
  const [photoCanvas, setPhotoCanvas] = useState<HTMLCanvasElement | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [receiptPreview, setReceiptPreview] = useState('')
  const [printing, setPrinting] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rawPhotoRef = useRef<HTMLCanvasElement | null>(null)
  const receiptCanvasRef = useRef<HTMLCanvasElement>(null)
  const logoImageRef = useRef<HTMLImageElement | null>(null)
  const printTimerRef = useRef<number | null>(null)
  const countdownRunRef = useRef(false)
  const currentLogIdRef = useRef<string | null>(null)

  const isQuizQuestion = step >= 0 && step < questions.length
  const done = step === questions.length
  const resultStage = !done
    ? 'inactive'
    : printing
      ? 'printing'
      : previewOpen
        ? 'preview'
        : cameraOpen
          ? 'camera'
          : choiceOpen
            ? 'choice'
            : 'result'

  const result = useMemo(() => {
    const one = answers.slice(0, 4).reduce((a, b) => a + b, 0)
    const two = answers.slice(4).reduce((a, b) => a + b, 0)
    const b = Math.round(((one - 4) / 16) * 100)
    const y = Math.round(((two - 4) / 16) * 100)
    const code = `${100 - b >= 50 ? 'A' : 'B'}${100 - y >= 50 ? 'X' : 'Y'}` as TypeCode
    return { code, a: 100 - b, b, x: 100 - y, y }
  }, [answers])
  const perfume = perfumes[result.code]

  const quizRemainingSeconds = Math.ceil(quizRemainingMs / 1000)
  const showQuizIdleWarning =
    isQuizQuestion && quizRemainingSeconds > 0 && quizRemainingSeconds <= QUIZ_WARN_REMAINING_SECONDS
  const quizWarningProgressPercent = Math.max(
    0,
    Math.min(100, (quizRemainingMs / (QUIZ_WARN_REMAINING_SECONDS * 1000)) * 100),
  )

  const remainingSeconds = Math.ceil(remainingMs / 1000)
  const resultProgressPercent = Math.max(
    0,
    Math.min(100, (remainingMs / (RESULT_IDLE_SECONDS * 1000)) * 100),
  )

  const touchResultActivity = () => setResultActivityTick((tick) => tick + 1)

  const answer = (value: number) => {
    const next = [...answers]
    next[step] = value
    setAnswers(next)
  }

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
  }, [])

  const restart = useCallback(() => {
    stopCamera()
    if (printTimerRef.current !== null) {
      window.clearTimeout(printTimerRef.current)
      printTimerRef.current = null
    }
    setAnswers(Array(questions.length).fill(0))
    setStep(-1)
    setQuizTimerResetKey(0)
    setQuizRemainingMs(QUIZ_IDLE_SECONDS * 1000)
    setRemainingMs(RESULT_IDLE_SECONDS * 1000)
    setResultActivityTick(0)
    setChoiceOpen(false)
    setCameraOpen(false)
    setCameraError('')
    setCameraMessage('카메라가 준비되면 촬영 버튼을 눌러주세요.')
    setPreviewOpen(false)
    setPrinting(false)
    setPhotoCanvas(null)
    rawPhotoRef.current = null
    setReceiptPreview('')
    setCountdown(null)
    countdownRunRef.current = false
    currentLogIdRef.current = null
  }, [stopCamera])

  // Preload lightweight Aroma:Mood SVG logo and all Korean font unicode-range slices
  // (Gowun Batang, Paperlogy, Pretendard, DM Sans) so questions & receipts render with zero FOUT.
  useEffect(() => {
    const img = new Image()
    img.src = aromaMoodLogo
    img.onload = () => {
      logoImageRef.current = img
    }
    if (document.fonts?.load) {
      const allStrings: string[] = [
        copy.intro.titleLine1,
        copy.intro.titleLine2,
        copy.intro.titleEmphasis,
        copy.intro.descriptionLine1,
        copy.intro.descriptionLine2,
        copy.intro.startButton,
        copy.intro.duration,
        copy.question.neutral,
        copy.question.previous,
        copy.question.next,
        copy.question.showResults,
        ...copy.questions.flatMap((q) => [q.text, q.left, q.right]),
        copy.result.titleLine1,
        copy.result.titleEmphasis,
        copy.result.descriptionLine1,
        copy.result.descriptionLine2,
        copy.result.restart,
        copy.result.returnNotice,
        ...Object.values(perfumes).flatMap((p) => [p.name, p.koreanName, p.artist || '', p.description]),
        RECEIPT_FOOTER_MESSAGE,
        '작가 아로마무드 사진 촬영 영수증 출력 미리보기 0123456789',
      ]
      const uniqueGlyphs = Array.from(new Set(allStrings.join(''))).join('')
      void Promise.allSettled([
        document.fonts.load('400 24px "Gowun Batang"', uniqueGlyphs),
        document.fonts.load('700 36px "Gowun Batang"', uniqueGlyphs),
        document.fonts.load('400 24px "Paperlogy"', uniqueGlyphs),
        document.fonts.load('700 24px "Paperlogy"', uniqueGlyphs),
        document.fonts.load('400 16px "Pretendard"', uniqueGlyphs),
        document.fonts.load('600 16px "Pretendard"', uniqueGlyphs),
        document.fonts.load('700 16px "Pretendard"', uniqueGlyphs),
        document.fonts.load('600 16px "DM Sans"', 'PERSONAL SCENT RECEIPT YOUR MATCH 0123456789'),
      ])
    }
  }, [])

  // Sync live print calibration settings saved from /ScentCuration/admin/
  const refreshPrintConfig = useCallback(async (): Promise<PrintConfig> => {
    let latest: PrintConfig = printConfigRef.current
    try {
      const local = window.localStorage.getItem(PRINT_CONFIG_STORAGE_KEY)
      if (local) latest = normalizePrintConfig(JSON.parse(local))
    } catch {}
    try {
      const res = await window.fetch('/api/print-config', { cache: 'no-store' })
      if (res.ok) {
        const cfg = await res.json()
        if (cfg && typeof cfg === 'object') {
          latest = normalizePrintConfig(cfg)
        }
      }
    } catch {}
    printConfigRef.current = latest
    setPhotoAspect(latest.photoAspect)
    return latest
  }, [])

  useEffect(() => {
    void refreshPrintConfig()
    const onStorage = (e: StorageEvent) => {
      if (e.key === PRINT_CONFIG_STORAGE_KEY && e.newValue) {
        try {
          const next = normalizePrintConfig(JSON.parse(e.newValue))
          printConfigRef.current = next
          setPhotoAspect(next.photoAspect)
        } catch {}
      }
    }
    const onFocus = () => {
      void refreshPrintConfig()
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', onFocus)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', onFocus)
    }
  }, [refreshPrintConfig])

  // Requirement 1: 90s idle timer on question pages (01~08).
  // Resets ONLY when advancing into/to the next question page (quizTimerResetKey),
  // never on mousemove, touch, scroll, or selecting an option on the same page.
  useEffect(() => {
    if (!isQuizQuestion) {
      setQuizRemainingMs(QUIZ_IDLE_SECONDS * 1000)
      return
    }
    const totalMs = QUIZ_IDLE_SECONDS * 1000
    const deadline = Date.now() + totalMs
    const update = () => {
      const remaining = Math.max(0, deadline - Date.now())
      setQuizRemainingMs(remaining)
      if (remaining === 0) restart()
    }
    update()
    const timer = window.setInterval(update, 200)
    return () => window.clearInterval(timer)
  }, [isQuizQuestion, quizTimerResetKey, restart])

  // Record each completed test once when entering the result screen.
  useEffect(() => {
    if (!done) {
      currentLogIdRef.current = null
      return
    }
    if (currentLogIdRef.current === null) {
      currentLogIdRef.current = appendTestLog(result.code, perfume.koreanName || perfume.name)
    }
  }, [done, result.code, perfume.koreanName, perfume.name])

  // Requirement 4 & 10: 120s auto-return timer across ALL post-test screens
  // (result, choice dialog, photo booth camera, receipt preview, printing).
  useEffect(() => {
    if (!done) {
      setRemainingMs(RESULT_IDLE_SECONDS * 1000)
      return
    }
    const totalMs = RESULT_IDLE_SECONDS * 1000
    const deadline = Date.now() + totalMs
    const update = () => {
      const remaining = Math.max(0, deadline - Date.now())
      setRemainingMs(remaining)
      if (remaining === 0) restart()
    }
    update()
    const timer = window.setInterval(update, 200)
    return () => window.clearInterval(timer)
  }, [done, resultStage, resultActivityTick, restart])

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
  }, [restart, stopCamera])

  const startTest = () => {
    setStep(0)
    setQuizTimerResetKey((k) => k + 1)
  }

  const goNextQuestion = () => {
    const nextStep = step + 1
    setStep(nextStep)
    if (nextStep < questions.length) setQuizTimerResetKey((k) => k + 1)
  }

  const makeReceipt = (photo: HTMLCanvasElement | null, cfg: PrintConfig = printConfigRef.current) => {
    const canvas = drawReceipt(perfume, photo, logoImageRef.current, cfg)
    if (receiptCanvasRef.current) {
      receiptCanvasRef.current.width = canvas.width
      receiptCanvasRef.current.height = canvas.height
      receiptCanvasRef.current.getContext('2d')?.drawImage(canvas, 0, 0)
    }
    const image = canvas.toDataURL('image/png')
    setReceiptPreview(image)
    return image
  }

  const queuePrint = async (cfgOverride?: PrintConfig) => {
    const activeCfg = cfgOverride ?? (await refreshPrintConfig())
    touchResultActivity()
    markTestLogPrinted(currentLogIdRef.current)
    setPrinting(true)
    setChoiceOpen(false)
    setCameraOpen(false)
    setPreviewOpen(false)
    if (printTimerRef.current !== null) window.clearTimeout(printTimerRef.current)
    printTimerRef.current = window.setTimeout(() => restart(), 30000)

    // Try standard ReceiptPrinterEncoder 1:1 ESC/POS direct RAW thermal print on offline kiosk server first.
    const targetCanvas = receiptCanvasRef.current
    if (targetCanvas && targetCanvas.width > 0 && targetCanvas.height > 0) {
      try {
        let escPosCanvas = targetCanvas
        if (rawPhotoRef.current && activeCfg.ditherMode === 'grayscale') {
          const fsPhoto = ditherPhoto(
            rawPhotoRef.current,
            activeCfg.brightness,
            activeCfg.contrast,
            activeCfg.claheClip,
            activeCfg.sharpen,
            'floydsteinberg',
            activeCfg.gamma,
            activeCfg.shadowFloor,
            activeCfg.contour,
          )
          escPosCanvas = drawReceipt(perfume, fsPhoto, logoImageRef.current, activeCfg)
        }
        const encoder = new ReceiptPrinterEncoder({
          language: 'esc-pos',
          imageMode: 'raster',
          feedBeforeCut: 0,
        })
        encoder
          .initialize()
          .align('center')
          .image(escPosCanvas, escPosCanvas.width, escPosCanvas.height, 'threshold', 128)
        if (activeCfg.feedBeforeCut > 0) {
          encoder.newline(activeCfg.feedBeforeCut)
        }
        const encoded = encoder.raw([0x1d, 0x56, 0x00]).encode()
        const rawEscPosBase64 = uint8ToBase64(encoded)
        const res = await window.fetch('/api/print-raw', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rawEscPosBase64,
            printerName: activeCfg.printerTarget,
            baudRate: activeCfg.baudRate,
          }),
        })
        if (res.ok) {
          const data = await res.json()
          if (data && data.ok) {
            // Direct ESC/POS succeeded — return to home cleanly after short confirmation pause.
            if (printTimerRef.current !== null) window.clearTimeout(printTimerRef.current)
            printTimerRef.current = window.setTimeout(() => restart(), 2500)
            return
          }
        }
      } catch {
        // Offline /api/print-raw unavailable (e.g. GitHub Pages) — fall back to browser print.
      }
    }

    window.requestAnimationFrame(() => window.print())
  }

  const printResultOnly = async () => {
    touchResultActivity()
    const latestCfg = await refreshPrintConfig()
    setPhotoCanvas(null)
    rawPhotoRef.current = null
    makeReceipt(null, latestCfg)
    void queuePrint(latestCfg)
  }

  const openPreview = async () => {
    touchResultActivity()
    const latestCfg = await refreshPrintConfig()
    makeReceipt(photoCanvas, latestCfg)
    setPreviewOpen(true)
  }

  const openCamera = async () => {
    touchResultActivity()
    void refreshPrintConfig()
    setChoiceOpen(false)
    setCameraError('')
    setCameraMessage('카메라 권한을 확인하고 있습니다…')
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
    touchResultActivity()
    countdownRunRef.current = true
    try {
      for (let n = 3; n > 0; n--) {
        setCountdown(n)
        await new Promise((resolve) => window.setTimeout(resolve, 1000))
        if (!streamRef.current) return
      }
      const latestCfg = await refreshPrintConfig()
      const srcW = video.videoWidth
      const srcH = video.videoHeight
      const ratio = getAspectRatioValue(latestCfg.photoAspect)
      let sx = 0
      let sy = 0
      let sw = srcW
      let sh = srcH
      if (ratio !== null) {
        const srcRatio = srcW / srcH
        if (srcRatio > ratio) {
          sw = srcH * ratio
          sx = (srcW - sw) / 2
        } else {
          sh = srcW / ratio
          sy = (srcH - sh) / 2
        }
      }
      const raw = document.createElement('canvas')
      raw.width = Math.max(200, 576 - latestCfg.inset * 2)
      raw.height = Math.max(1, Math.round((raw.width * sh) / sw))
      const rawContext = raw.getContext('2d', { willReadFrequently: true })
      if (!rawContext) throw new Error('사진 캔버스를 만들 수 없습니다.')
      rawContext.save()
      rawContext.translate(raw.width, 0)
      rawContext.scale(-1, 1)
      rawContext.drawImage(video, sx, sy, sw, sh, 0, 0, raw.width, raw.height)
      rawContext.restore()
      rawPhotoRef.current = raw
      const photo = ditherPhoto(
        raw,
        latestCfg.brightness,
        latestCfg.contrast,
        latestCfg.claheClip,
        latestCfg.sharpen,
        latestCfg.ditherMode,
        latestCfg.gamma,
        latestCfg.shadowFloor,
        latestCfg.contour,
      )
      setPhotoCanvas(photo)
      stopCamera()
      setCameraOpen(false)
      setCountdown(null)
      countdownRunRef.current = false
      makeReceipt(photo, latestCfg)
      void queuePrint(latestCfg)
    } catch (error) {
      setCameraError(error instanceof Error ? error.message : '사진을 처리하지 못했습니다.')
      setCountdown(null)
      countdownRunRef.current = false
    }
  }

  const renderBoothReturnTimer = () => (
    <div className="booth-return-timer" aria-label={`${copy.result.timerAriaLabel} ${remainingSeconds}초`}>
      <div className="booth-return-meta">
        <span>{copy.result.returnNotice}</span>
        <time className="timer-value mono">{formatClock(remainingSeconds)}</time>
      </div>
      <div className="timer-track">
        <span style={{ width: `${resultProgressPercent}%` }} />
      </div>
    </div>
  )

  return (
    <main className="shell">
      <section className="site">
        <div className={`content ${done ? 'result-view' : 'quiz-view'}`}>
          <section className="main-panel">
            <div className="main-copy">
              {step === -1 ? (
                <>
                  <div className="eyebrow">
                    <span className="eyebrow-dot" /> {copy.intro.eyebrow} <span className="mono">No. 01</span>
                  </div>
                  <h1>
                    {copy.intro.titleLine1} <em>{copy.intro.titleLine2}</em>
                    <br />
                    {copy.intro.titleEmphasis}
                  </h1>
                  <p className="intro-desc">
                    {copy.intro.descriptionLine1}
                    <br />
                    {copy.intro.descriptionLine2}
                  </p>
                  <button className="primary-btn" onClick={startTest}>
                    <span>{copy.intro.startButton}</span>
                    <ArrowRight size={17} />
                  </button>
                  <div className="intro-foot mono">
                    <span>{copy.intro.testSummary}</span>
                    <span>
                      {copy.intro.duration} <ArrowDown size={12} />
                    </span>
                  </div>
                </>
              ) : done ? (
                <>
                  <div className="result-profile-block">
                    <div className="eyebrow">
                      <span className="eyebrow-dot" /> {copy.result.eyebrow}
                    </div>
                    <div className="result-head">
                      <div>
                        <h1 className="result-title">
                          {copy.result.titleLine1}
                          <br />
                          <em>{copy.result.titleEmphasis}</em>
                        </h1>
                      </div>
                      <p className="result-desc">
                        {copy.result.descriptionLine1}
                        <br />
                        {copy.result.descriptionLine2}
                      </p>
                    </div>
                  </div>
                  <div className="score-card">
                    <div className="score-head">
                      <span>{copy.result.spectrumTitle}</span>
                    </div>
                    <QuadrantGraph
                      aScore={result.a}
                      bScore={result.b}
                      xScore={result.x}
                      yScore={result.y}
                      perfumeName={perfume.koreanName || perfume.name}
                    />
                  </div>
                  <div className="result-actions">
                    <button className="restart-btn" onClick={restart}>
                      <RotateCcw size={14} /> {copy.result.restart}
                    </button>
                    <button
                      className="print-receipt-btn"
                      onClick={() => {
                        touchResultActivity()
                        setChoiceOpen(true)
                      }}
                    >
                      결과 및 포토 영수증 출력하기 <ArrowRight size={15} />
                    </button>
                    <button className="preview-receipt-btn" onClick={openPreview}>
                      영수증 미리보기 / 저장
                    </button>
                    <p className="return-note">{copy.result.returnNotice}</p>
                    <div className="return-timer" aria-label={`${copy.result.timerAriaLabel} ${remainingSeconds}초`}>
                      <div className="timer-track">
                        <span style={{ width: `${resultProgressPercent}%` }} />
                      </div>
                      <time className="timer-value mono">{formatClock(remainingSeconds)}</time>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="eyebrow">
                    <span className="eyebrow-dot" /> {copy.question.eyebrow} <span className="mono">No. 01</span>
                  </div>
                  <div className="question-meta mono">
                    <span>
                      {copy.question.numberLabel} {String(step + 1).padStart(2, '0')}
                    </span>
                    <span>
                      {String(step + 1).padStart(2, '0')} <b>/</b> {String(copy.question.total).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="progress-track">
                    <span style={{ width: `${((step + 1) / copy.question.total) * 100}%` }} />
                  </div>
                  <h2 className="question-title">{questions[step].text}</h2>
                  <div className="scale-labels">
                    <span>{questions[step].left}</span>
                    <span>{copy.question.neutral}</span>
                    <span>{questions[step].right}</span>
                  </div>
                  <div className="scale" role="radiogroup" aria-label={copy.question.scaleAriaLabel}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        role="radio"
                        aria-checked={answers[step] === n}
                        aria-label={`${n}점`}
                        className={`scale-point ${answers[step] === n ? 'selected' : ''} ${n === 3 ? 'neutral' : ''}`}
                        onClick={() => answer(n)}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <div className="question-nav">
                    <button className="back-btn" onClick={() => setStep(step - 1)} disabled={step === 0}>
                      <ArrowLeft size={15} /> {copy.question.previous}
                    </button>
                    <span className="mono">
                      {String(step + 1).padStart(2, '0')} / {String(copy.question.total).padStart(2, '0')}
                    </span>
                    <button className="next-btn" onClick={goNextQuestion} disabled={!answers[step]}>
                      {step === questions.length - 1 ? copy.question.showResults : copy.question.next}{' '}
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </>
              )}
            </div>
          </section>
          {done && (
            <aside className="visual-panel">
              <div
                className="visual-image"
                aria-label={copy.fragrance.imageAlt}
                style={{ backgroundImage: `url('${perfume.image}')` }}
              >
                <div className="image-overlay" />
              </div>
              <div className="visual-caption">
                <div className="caption-top mono">
                  <span>{copy.fragrance.matchLabel}</span>
                  <span>{copy.fragrance.brandLabel}</span>
                </div>
                <div className="perfume-name">{perfume.koreanName || perfume.name}</div>
                {formatPerfumeCredit(perfume) && <div className="perfume-artist">{formatPerfumeCredit(perfume)}</div>}
                <div className="perfume-desc-blocks">
                  {perfume.description
                    .split(',')
                    .map((part) => part.trim())
                    .filter(Boolean)
                    .map((part) => (
                      <span key={part} className="perfume-desc-block">
                        {part}
                      </span>
                    ))}
                </div>
              </div>
            </aside>
          )}
          {done && (
            <div className="result-corner-logos" aria-label="전시기획팀 이음 · AROMA:MOOD">
              <img src={ieumLogo} alt="전시기획팀 이음" className="result-logo-ieum" />
              <img src={aromaMoodLogo} alt="AROMA:MOOD" className="result-logo-aroma" />
            </div>
          )}
        </div>
      </section>

      {showQuizIdleWarning && (
        <aside className="idle-warning-toast" role="alert" aria-live="polite">
          <div className="idle-warning-head">
            <span className="idle-warning-badge mono">AUTO RESET</span>
            <time className="idle-warning-count mono">{formatClock(quizRemainingSeconds)}</time>
          </div>
          <p className="idle-warning-title">30초 뒤에 홈 화면으로 이동합니다</p>
          <p className="idle-warning-sub">
            남은 시간 <strong>{quizRemainingSeconds}초</strong> · 다음 질문으로 넘어가면 타이머가 초기화됩니다.
          </p>
          <div className="timer-track idle-warning-track">
            <span style={{ width: `${quizWarningProgressPercent}%` }} />
          </div>
        </aside>
      )}

      {choiceOpen && (
        <div className="booth-overlay" role="presentation">
          <section className="booth-dialog choice-dialog" role="dialog" aria-modal="true" aria-labelledby="choice-title">
            <div className="booth-eyebrow mono">AROMA:MOOD · RECEIPT</div>
            <h2 id="choice-title">결과지와 함께 영수증 사진을 촬영할까요?</h2>
            <p>촬영한 사진은 결과 영수증에 함께 인쇄됩니다.</p>
            <div className="choice-actions">
              <button className="booth-button secondary" onClick={printResultOnly}>
                아니오 / 결과만 출력하기
              </button>
              <button className="booth-button primary" onClick={openCamera}>
                네 / 사진과 함께 출력하기 <ArrowRight size={15} />
              </button>
            </div>
            {renderBoothReturnTimer()}
            <button
              className="booth-close"
              onClick={() => {
                touchResultActivity()
                setChoiceOpen(false)
              }}
            >
              닫기
            </button>
          </section>
        </div>
      )}

      {cameraOpen && (
        <div className="booth-overlay" role="presentation">
          <section className="booth-dialog camera-dialog" role="dialog" aria-modal="true" aria-labelledby="camera-title">
            <div className="booth-eyebrow mono">PHOTO BOOTH · 80 MM</div>
            <h2 id="camera-title">향기와 오늘의 모습을 남겨요.</h2>
            <div
              className="camera-preview"
              style={{
                aspectRatio: photoAspect === 'original' ? '4 / 3' : photoAspect.replace(':', ' / '),
                width:
                  photoAspect === '3:4'
                    ? 'min(100%, 39vh, 345px)'
                    : photoAspect === '1:1'
                      ? 'min(100%, 52vh, 460px)'
                      : photoAspect === '4:3'
                        ? 'min(100%, 68vh, 580px)'
                        : '100%',
              }}
            >
              <video ref={videoRef} autoPlay playsInline muted />
              <div className={`camera-countdown ${countdown !== null ? 'visible' : ''}`}>{countdown}</div>
              {!streamRef.current && <div className="camera-placeholder">웹캠 미리보기</div>}
            </div>
            <p className="camera-message">{cameraError || cameraMessage}</p>
            <div className="camera-actions">
              <button
                className="booth-button secondary"
                onClick={() => {
                  touchResultActivity()
                  stopCamera()
                  setCameraOpen(false)
                  setCountdown(null)
                  countdownRunRef.current = false
                }}
              >
                취소
              </button>
              <button
                className="booth-button primary"
                onClick={captureAndPrint}
                disabled={!streamRef.current || countdown !== null}
              >
                3초 후 촬영 · 인쇄
              </button>
            </div>
            {renderBoothReturnTimer()}
          </section>
        </div>
      )}

      {previewOpen && (
        <div className="booth-overlay" role="presentation">
          <section className="booth-dialog preview-dialog" role="dialog" aria-modal="true" aria-labelledby="preview-title">
            <div className="booth-eyebrow mono">PRINT PREVIEW · 576 PX</div>
            <h2 id="preview-title">영수증 미리보기</h2>
            <div className="receipt-preview-frame">
              <img src={receiptPreview} alt="영수증 미리보기" />
            </div>
            <div className="camera-actions">
              <button
                className="booth-button secondary"
                onClick={() => {
                  touchResultActivity()
                  setPreviewOpen(false)
                }}
              >
                닫기
              </button>
              <a
                className="booth-button secondary download-button"
                href={receiptPreview}
                download="aroma-mood-receipt.png"
                onClick={touchResultActivity}
              >
                PNG 저장
              </a>
              <button className="booth-button primary" onClick={() => void queuePrint()}>
                인쇄하기
              </button>
            </div>
            {renderBoothReturnTimer()}
          </section>
        </div>
      )}

      <div className="print-only">
        <canvas ref={receiptCanvasRef} />
      </div>
    </main>
  )
}

function QuadrantGraph({
  aScore,
  bScore,
  xScore,
  yScore,
  perfumeName,
}: {
  aScore: number
  bScore: number
  xScore: number
  yScore: number
  perfumeName: string
}) {
  const x = 42 + (bScore / 100) * 336
  const y = 28 + (yScore / 100) * 228
  return (
    <div className="quadrant-graph">
      <svg
        viewBox="0 0 420 302"
        role="img"
        aria-label={`향 취향 사분면: A ${aScore}%, B ${bScore}%, X ${xScore}%, Y ${yScore}%, 결과 ${perfumeName}`}
      >
        <text className="quad-axis" x="210" y="16" textAnchor="middle">
          X · {xScore}%
        </text>
        <rect className="quad-field" x="42" y="28" width="336" height="228" rx="2" />
        <line className="quad-cross" x1="210" y1="28" x2="210" y2="256" />
        <line className="quad-cross" x1="42" y1="142" x2="378" y2="142" />
        <text className="quad-type" x="60" y="51">
          AX
        </text>
        <text className="quad-type" x="360" y="51" textAnchor="end">
          BX
        </text>
        <text className="quad-type" x="60" y="240">
          AY
        </text>
        <text className="quad-type" x="360" y="240" textAnchor="end">
          BY
        </text>
        <circle className="quad-point-halo" cx={x} cy={y} r="13" />
        <circle className="quad-point" cx={x} cy={y} r="6" />
        <text className="quad-axis" x="210" y="286" textAnchor="middle">
          Y · {yScore}%
        </text>
        <text className="quad-axis" x="14" y="146" textAnchor="middle">
          A · {aScore}%
        </text>
        <text className="quad-axis" x="406" y="146" textAnchor="middle">
          B · {bScore}%
        </text>
      </svg>
      <div className="quadrant-result mono">
        {window.fragranceQuizContent.copy.result.typeLabel} <strong>{perfumeName}</strong>
      </div>
    </div>
  )
}

export default App

function uint8ToBase64(bytes: Uint8Array) {
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return window.btoa(bin)
}

function applyCLAHE(lum: Float32Array, w: number, h: number, clipLimit: number, tilesX = 6, tilesY = 6) {
  if (clipLimit <= 0) return lum
  const tileW = w / tilesX
  const tileH = h / tilesY
  const cdfs: Float32Array[][] = new Array(tilesY)

  for (let ty = 0; ty < tilesY; ty += 1) {
    cdfs[ty] = new Array(tilesX)
    const y0 = Math.floor(ty * tileH)
    const y1 = ty === tilesY - 1 ? h : Math.floor((ty + 1) * tileH)
    for (let tx = 0; tx < tilesX; tx += 1) {
      const x0 = Math.floor(tx * tileW)
      const x1 = tx === tilesX - 1 ? w : Math.floor((tx + 1) * tileW)
      const hist = new Uint32Array(256)
      let count = 0
      for (let y = y0; y < y1; y += 1) {
        const row = y * w
        for (let x = x0; x < x1; x += 1) {
          const v = Math.max(0, Math.min(255, Math.round(lum[row + x])))
          hist[v] += 1
          count += 1
        }
      }
      const limit = Math.max(1, Math.round((clipLimit * count) / 256))
      let excess = 0
      for (let i = 0; i < 256; i += 1) {
        if (hist[i] > limit) {
          excess += hist[i] - limit
          hist[i] = limit
        }
      }
      const redist = Math.floor(excess / 256)
      const rem = excess - redist * 256
      for (let i = 0; i < 256; i += 1) {
        hist[i] += redist + (i < rem ? 1 : 0)
      }
      const cdf = new Float32Array(256)
      let acc = 0
      const scale = 255 / Math.max(1, count)
      for (let i = 0; i < 256; i += 1) {
        acc += hist[i]
        cdf[i] = acc * scale
      }
      cdfs[ty][tx] = cdf
    }
  }

  const out = new Float32Array(w * h)
  for (let y = 0; y < h; y += 1) {
    const fy = (y + 0.5) / tileH - 0.5
    const ty0 = Math.max(0, Math.min(tilesY - 1, Math.floor(fy)))
    const ty1 = Math.max(0, Math.min(tilesY - 1, ty0 + 1))
    const wy = Math.max(0, Math.min(1, fy - ty0))
    for (let x = 0; x < w; x += 1) {
      const fx = (x + 0.5) / tileW - 0.5
      const tx0 = Math.max(0, Math.min(tilesX - 1, Math.floor(fx)))
      const tx1 = Math.max(0, Math.min(tilesX - 1, tx0 + 1))
      const wx = Math.max(0, Math.min(1, fx - tx0))
      const idx = y * w + x
      const v = Math.max(0, Math.min(255, Math.round(lum[idx])))
      const top = cdfs[ty0][tx0][v] * (1 - wx) + cdfs[ty0][tx1][v] * wx
      const bot = cdfs[ty1][tx0][v] * (1 - wx) + cdfs[ty1][tx1][v] * wx
      out[idx] = top * (1 - wy) + bot * wy
    }
  }
  return out
}

function applyUnsharpMask(lum: Float32Array, w: number, h: number, amount: number) {
  if (amount <= 0) return lum
  const out = new Float32Array(w * h)
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const idx = y * w + x
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
        out[idx] = lum[idx]
        continue
      }
      const blur =
        (lum[idx - w - 1] +
          2 * lum[idx - w] +
          lum[idx - w + 1] +
          2 * lum[idx - 1] +
          4 * lum[idx] +
          2 * lum[idx + 1] +
          lum[idx + w - 1] +
          2 * lum[idx + w] +
          lum[idx + w + 1]) /
        16
      out[idx] = Math.max(0, Math.min(255, lum[idx] + amount * (lum[idx] - blur)))
    }
  }
  return out
}

function applySobelContour(
  srcLum: Float32Array,
  tonedLum: Float32Array,
  w: number,
  h: number,
  strength: number,
) {
  if (strength <= 0) return tonedLum
  const out = new Float32Array(w * h)
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const idx = y * w + x
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
        out[idx] = tonedLum[idx]
        continue
      }
      const tl = srcLum[idx - w - 1]
      const tc = srcLum[idx - w]
      const tr = srcLum[idx - w + 1]
      const ml = srcLum[idx - 1]
      const mr = srcLum[idx + 1]
      const bl = srcLum[idx + w - 1]
      const bc = srcLum[idx + w]
      const br = srcLum[idx + w + 1]
      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br
      const mag = Math.sqrt(gx * gx + gy * gy) * 0.25
      const edge = Math.max(0, mag - 14)
      out[idx] = Math.max(0, tonedLum[idx] - edge * strength * 1.4)
    }
  }
  return out
}

function ditherPhoto(
  source: HTMLCanvasElement,
  brightness: number,
  contrast: number,
  claheClip: number,
  sharpen: number,
  mode: DitherMode,
  gamma = 2.4,
  shadowFloor = 85,
  contour = 0.35,
) {
  const w = source.width
  const h = source.height
  const work = document.createElement('canvas')
  work.width = w
  work.height = h
  const wctx = work.getContext('2d', { willReadFrequently: true })!
  wctx.drawImage(source, 0, 0, w, h)
  const image = wctx.getImageData(0, 0, w, h)
  const data = image.data

  let lum = new Float32Array(w * h)
  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    lum[p] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
  }
  const origLum = new Float32Array(lum)

  if (claheClip > 0) lum = applyCLAHE(lum, w, h, claheClip, 6, 6)

  const safeGamma = Math.max(0.5, gamma)
  const floor = Math.max(0, Math.min(140, shadowFloor))
  const factor = (259 * (contrast + 255)) / (255 * (259 - contrast))
  let toned = new Float32Array(w * h)
  for (let p = 0; p < lum.length; p += 1) {
    const norm = Math.max(0, Math.min(1, lum[p] / 255))
    const lifted = Math.pow(norm, 1 / safeGamma) * 255
    const bc = factor * (lifted - 128) + 128 + brightness
    const floored = floor + (Math.max(0, Math.min(255, bc)) / 255) * (255 - floor)
    toned[p] = Math.max(0, Math.min(255, floored))
  }

  if (sharpen > 0) toned = applyUnsharpMask(toned, w, h, sharpen)
  if (contour > 0) toned = applySobelContour(origLum, toned, w, h, contour)

  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const v = Math.max(0, Math.min(255, Math.round(toned[p])))
    data[i] = v
    data[i + 1] = v
    data[i + 2] = v
    data[i + 3] = 255
  }

  if (mode !== 'grayscale') {
    const buf = new Float32Array(w * h)
    for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
      buf[p] = data[i]
    }
    if (mode === 'threshold') {
      for (let p = 0; p < buf.length; p += 1) {
        const v = buf[p] < 128 ? 0 : 255
        const i = p * 4
        data[i] = v
        data[i + 1] = v
        data[i + 2] = v
        data[i + 3] = 255
      }
    } else if (mode === 'bayer') {
      const B4 = [
        [0, 8, 2, 10],
        [12, 4, 14, 6],
        [3, 11, 1, 9],
        [15, 7, 13, 5],
      ]
      for (let y = 0; y < h; y += 1) {
        const row = B4[y & 3]
        for (let x = 0; x < w; x += 1) {
          const idx = y * w + x
          const thresh = ((row[x & 3] + 0.5) / 16) * 255
          const v = buf[idx] < thresh ? 0 : 255
          const i = idx * 4
          data[i] = v
          data[i + 1] = v
          data[i + 2] = v
          data[i + 3] = 255
        }
      }
    } else {
      const spread = (x: number, y: number, err: number) => {
        if (x >= 0 && x < w && y >= 0 && y < h) buf[y * w + x] += err
      }
      for (let y = 0; y < h; y += 1) {
        const reverse = (y & 1) === 1
        const dir = reverse ? -1 : 1
        const startX = reverse ? w - 1 : 0
        const endX = reverse ? -1 : w
        for (let x = startX; x !== endX; x += dir) {
          const idx = y * w + x
          const oldVal = buf[idx]
          const nextVal = oldVal < 128 ? 0 : 255
          const err = oldVal - nextVal
          const i = idx * 4
          data[i] = nextVal
          data[i + 1] = nextVal
          data[i + 2] = nextVal
          data[i + 3] = 255
          if (mode === 'jarvis') {
            const d = err / 48
            spread(x + dir, y, d * 7)
            spread(x + 2 * dir, y, d * 5)
            spread(x - 2 * dir, y + 1, d * 3)
            spread(x - dir, y + 1, d * 5)
            spread(x, y + 1, d * 7)
            spread(x + dir, y + 1, d * 5)
            spread(x + 2 * dir, y + 1, d * 3)
            spread(x - 2 * dir, y + 2, d * 1)
            spread(x - dir, y + 2, d * 3)
            spread(x, y + 2, d * 5)
            spread(x + dir, y + 2, d * 3)
            spread(x + 2 * dir, y + 2, d * 1)
          } else if (mode === 'atkinson') {
            const part = err / 8
            spread(x + dir, y, part)
            spread(x + 2 * dir, y, part)
            spread(x - dir, y + 1, part)
            spread(x, y + 1, part)
            spread(x + dir, y + 1, part)
            spread(x, y + 2, part)
          } else {
            spread(x + dir, y, (err * 7) / 16)
            spread(x - dir, y + 1, (err * 3) / 16)
            spread(x, y + 1, (err * 5) / 16)
            spread(x + dir, y + 1, (err * 1) / 16)
          }
        }
      }
    }
  }

  wctx.putImageData(image, 0, 0)
  return work
}

function wrapCanvasText(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (context.measureText(candidate).width <= maxWidth || !line) line = candidate
    else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  return lines
}

function formatPerfumeCredit(perfume: Perfume): string {
  if (perfume.artistLabel) return perfume.artistLabel
  if (!perfume.artist) return ''
  return perfume.artist === '아로마무드' ? '아로마무드' : `${perfume.artist} 작가`
}

function drawReceipt(
  perfume: (typeof window.fragranceQuizContent.perfumes)[TypeCode],
  photo: HTMLCanvasElement | null,
  logoImage: HTMLImageElement | null,
  cfg: PrintConfig = DEFAULT_PRINT_CONFIG,
) {
  const width = 576
  const inset = cfg.inset
  const textWidth = width - inset * 2
  const leftX = Math.max(0, Math.min(width - textWidth, inset + cfg.offsetX))
  const rightX = leftX + textWidth
  const centerX = leftX + textWidth / 2
  const topPadding = cfg.topMargin
  const bottomPadding = cfg.bottomMargin
  const s = cfg.fontScale

  const labelSz = Math.round(20 * s)
  const titleSz = Math.round(36 * s)
  const artistSz = Math.round(22 * s)
  const descSz = Math.round(25 * s)
  const footerSz = Math.round(21 * s)
  const descriptionLineHeight = Math.round(36 * s)
  const footerMessageLineHeight = Math.round(31 * s)

  const descriptionFont = `700 ${descSz}px "Gowun Batang", "Paperlogy", serif`
  const footerMessageFont = `700 ${footerSz}px "Gowun Batang", "Paperlogy", serif`

  const probe = document.createElement('canvas').getContext('2d')!
  probe.font = descriptionFont
  const descriptionLines = wrapCanvasText(probe, perfume.description, textWidth)

  probe.font = footerMessageFont
  const footerMessageLines = wrapCanvasText(probe, RECEIPT_FOOTER_MESSAGE, textWidth)

  const hasLogo = Boolean(logoImage && logoImage.naturalWidth > 0)
  const logoWidth = Math.round(152 * s)
  const logoHeight = hasLogo
    ? Math.round((logoImage!.naturalHeight / logoImage!.naturalWidth) * logoWidth)
    : 34

  const photoScale = photo ? textWidth / photo.width : 0
  const photoWidth = photo ? Math.round(photo.width * photoScale) : 0
  const photoHeight = photo ? Math.round(photo.height * photoScale) : 0

  const perfumeDisplayName = perfume.koreanName || perfume.name
  const artistCredit = formatPerfumeCredit(perfume)

  // Pass 1: compute exact content height so top and bottom padding are strictly equal.
  let measureY = topPadding
  if (photo) {
    measureY += labelSz + 20 // PERSONAL SCENT RECEIPT + direct gap to photo (no rule)
    measureY += photoHeight + 24 // photo + gap to rule
    measureY += 24 // rule + gap
  } else {
    measureY += labelSz + 20 // PERSONAL SCENT RECEIPT + gap to rule
    measureY += 24 // rule + gap
  }
  measureY += labelSz + 20 // YOUR MATCH + gap
  if (artistCredit) {
    measureY += titleSz + 14 // perfume name + gap to artist
    measureY += artistSz + 22 // artist credit + gap to description
  } else {
    measureY += titleSz + 24 // unified Korean perfume name + comfortable gap to description (no rule)
  }
  measureY += descriptionLines.length * descriptionLineHeight
  measureY += 18 // gap to rule
  measureY += 24 // rule + gap
  measureY += labelSz + 16 // timestamp + gap
  measureY += Math.max(0, footerMessageLines.length - 1) * footerMessageLineHeight + footerSz + 2 // exhibition message
  measureY += 22 + logoHeight // gap + bottom logo

  const height = Math.ceil((measureY + bottomPadding) / 8) * 8
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#000000'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'

  // Pass 2: draw with exact same coordinates.
  let y = topPadding
  ctx.font = `600 ${labelSz}px "DM Sans", sans-serif`
  ctx.fillText('PERSONAL SCENT RECEIPT', centerX, y)

  let photoTopY = 0
  if (photo) {
    y += labelSz + 20
    photoTopY = y
    y += photoHeight + 24
    drawRule(ctx, y, leftX, rightX)
    y += 24
  } else {
    y += labelSz + 20
    drawRule(ctx, y, leftX, rightX)
    y += 24
  }

  ctx.font = `600 ${labelSz}px "DM Sans", sans-serif`
  ctx.fillText('YOUR MATCH', centerX, y)
  y += labelSz + 20

  ctx.font = `700 ${titleSz}px "Gowun Batang", "Paperlogy", serif`
  ctx.fillText(perfumeDisplayName, centerX, y)
  if (artistCredit) {
    y += titleSz + 14
    ctx.font = `700 ${artistSz}px "Gowun Batang", "Paperlogy", serif`
    ctx.fillStyle = '#000000'
    ctx.fillText(artistCredit, centerX, y)
    y += artistSz + 22
  } else {
    y += titleSz + 24
  }

  ctx.textAlign = 'center'
  ctx.font = descriptionFont
  for (const line of descriptionLines) {
    ctx.fillText(line, centerX, y)
    y += descriptionLineHeight
  }

  y += 18
  drawRule(ctx, y, leftX, rightX)
  y += 24

  ctx.textAlign = 'center'
  ctx.font = `600 ${labelSz}px "DM Sans", "Gowun Batang", sans-serif`
  ctx.fillText(
    new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeStyle: 'short' }).format(new Date()),
    centerX,
    y,
  )
  y += labelSz + 16

  ctx.font = footerMessageFont
  for (let i = 0; i < footerMessageLines.length; i++) {
    ctx.fillText(footerMessageLines[i], centerX, y)
    y += i < footerMessageLines.length - 1 ? footerMessageLineHeight : footerSz + 2
  }

  const logoTopY = y + 22

  // Pass A: Crisp 1-bit binarization for text & rules (threshold 140 — eliminates stroke bleeding).
  const imgData = ctx.getImageData(0, 0, width, height)
  const px = imgData.data
  for (let i = 0; i < px.length; i += 4) {
    const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]
    const v = lum < cfg.textThreshold ? 0 : 255
    px[i] = v
    px[i + 1] = v
    px[i + 2] = v
    px[i + 3] = 255
  }
  ctx.putImageData(imgData, 0, 0)

  // Pass B: Draw Aroma:Mood logo with higher threshold (210) so fine emblem strokes stay solid.
  if (hasLogo && logoImage) {
    const logoCanvas = document.createElement('canvas')
    logoCanvas.width = logoWidth
    logoCanvas.height = logoHeight
    const lctx = logoCanvas.getContext('2d')!
    lctx.fillStyle = '#ffffff'
    lctx.fillRect(0, 0, logoWidth, logoHeight)
    lctx.drawImage(logoImage, 0, 0, logoWidth, logoHeight)
    const ldata = lctx.getImageData(0, 0, logoWidth, logoHeight)
    const lp = ldata.data
    for (let i = 0; i < lp.length; i += 4) {
      const lum = 0.299 * lp[i] + 0.587 * lp[i + 1] + 0.114 * lp[i + 2]
      const v = lum < cfg.logoThreshold ? 0 : 255
      lp[i] = v
      lp[i + 1] = v
      lp[i + 2] = v
      lp[i + 3] = 255
    }
    lctx.putImageData(ldata, 0, 0)
    ctx.drawImage(logoCanvas, Math.round(centerX - logoWidth / 2), logoTopY)
  } else {
    ctx.font = `700 ${Math.round(32 * s)}px "DM Sans", sans-serif`
    ctx.fillText('AROMA:MOOD', centerX, logoTopY)
  }

  // Draw the processed photo AFTER thresholding so grayscale / dithered tones are preserved cleanly.
  if (photo) {
    ctx.save()
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(photo, Math.round(centerX - photoWidth / 2), photoTopY, photoWidth, photoHeight)
    ctx.restore()
  }

  return canvas
}

function drawRule(ctx: CanvasRenderingContext2D, y: number, leftX = 6, rightX = 570) {
  ctx.save()
  ctx.strokeStyle = '#000000'
  ctx.lineWidth = 2
  ctx.setLineDash([6, 6])
  ctx.beginPath()
  ctx.moveTo(leftX, y)
  ctx.lineTo(rightX, y)
  ctx.stroke()
  ctx.restore()
}
