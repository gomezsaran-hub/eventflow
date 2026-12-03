import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Alert from '../../components/Alert/Alert.jsx'
import Button from '../../components/Button/Button.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import ErrorState from '../../components/ErrorState/ErrorState.jsx'
import FormField from '../../components/FormField/FormField.jsx'
import LoadingState from '../../components/LoadingState/LoadingState.jsx'
import StaleDataAlert from '../../components/StaleDataAlert/StaleDataAlert.jsx'
import useOfflineQuery from '../../hooks/useOfflineQuery.js'
import { getStaffEvent } from '../../services/api/eventsService.js'
import { checkInTicket } from '../../services/api/ticketsService.js'
import { createQrScanner, getQrScannerAvailability } from '../../services/device/qrScannerService.js'
import { useAuth } from '../../state/AuthContext.jsx'
import { formatDateTimeEsCo } from '../../utils/dateFormatting.js'
import './StaffScannerPage.css'

const OFFLINE_MESSAGE = 'Sin conexión: no se puede validar, reintenta cuando vuelva la red.'
const COOLDOWN_MS = 1600
const SCANNER_ELEMENT_ID = 'staff-qr-reader'

const RESULT_PRESENTATION = {
  ok: {
    title: 'Entrada válida',
    className: 'staff-scan-result--valid',
    icon: '✓',
    timeLabel: 'Ingreso registrado',
  },
  already_used: {
    title: 'Esta entrada ya fue utilizada',
    className: 'staff-scan-result--used',
    icon: '×',
    timeLabel: 'Primer ingreso',
  },
  wrong_event: {
    title: 'Evento incorrecto',
    className: 'staff-scan-result--warning',
    icon: '!',
  },
  not_found: {
    title: 'Entrada no encontrada',
    className: 'staff-scan-result--warning',
    icon: '!',
  },
}

const CAMERA_STATUS_LABELS = {
  idle: 'Permiso pendiente',
  requesting: 'Solicitando permiso…',
  granted: 'Permiso concedido',
  denied: 'Permiso denegado',
  unavailable: 'Cámara no disponible',
}

function playTone(context, isValid) {
  if (!context || context.state !== 'running') {
    return
  }

  const oscillator = context.createOscillator()
  const volume = context.createGain()
  const now = context.currentTime

  oscillator.type = 'sine'
  oscillator.frequency.value = isValid ? 880 : 260
  volume.gain.setValueAtTime(0.06, now)
  volume.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
  oscillator.connect(volume)
  volume.connect(context.destination)
  oscillator.start(now)
  oscillator.stop(now + 0.18)
}

function StaffScannerPage() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const loadEvent = useCallback(() => getStaffEvent(eventId), [eventId])
  const {
    data: event,
    isLoading,
    errorMessage,
    isStale,
    refresh,
  } = useOfflineQuery(`staff:event:${user?.id || 'staff'}:${eventId}`, loadEvent)

  const [isOnline, setIsOnline] = useState(() => navigator.onLine)
  const [cameraAvailability] = useState(() => getQrScannerAvailability())
  const [cameraStatus, setCameraStatus] = useState(
    cameraAvailability.available ? 'idle' : 'unavailable',
  )
  const [cameraMessage, setCameraMessage] = useState(cameraAvailability.message)
  const [isScannerActive, setIsScannerActive] = useState(false)
  const [manualCode, setManualCode] = useState('')
  const [validationResult, setValidationResult] = useState(null)
  const [validationError, setValidationError] = useState('')
  const [isValidating, setIsValidating] = useState(false)
  const [isCoolingDown, setIsCoolingDown] = useState(false)
  const [sessionCheckInCount, setSessionCheckInCount] = useState(0)
  const [vibrationEnabled, setVibrationEnabled] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(false)
  const [soundMessage, setSoundMessage] = useState('')

  const scannerRef = useRef(null)
  const scanLockRef = useRef(false)
  const cooldownRef = useRef(null)
  const lastScanAtRef = useRef(0)
  const audioContextRef = useRef(null)
  const mountedRef = useRef(true)
  const feedbackOptionsRef = useRef({ vibrationEnabled, soundEnabled })
  feedbackOptionsRef.current = { vibrationEnabled, soundEnabled }

  const stopScanner = useCallback(async () => {
    const scanner = scannerRef.current
    if (!scanner) {
      return
    }

    scannerRef.current = null
    try {
      await scanner.stop()
      if (mountedRef.current) {
        setIsScannerActive(false)
        setCameraStatus((current) => current === 'requesting' ? 'idle' : current)
      }
    } catch (error) {
      if (mountedRef.current) {
        setIsScannerActive(false)
        setCameraStatus('unavailable')
        setCameraMessage(`No se pudo liberar la cámara: ${error.message}`)
      }
    }
  }, [])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (cooldownRef.current) {
        window.clearTimeout(cooldownRef.current)
      }

      const scanner = scannerRef.current
      scannerRef.current = null
      if (scanner) {
        scanner.stop().catch((error) => {
          console.error('No se pudo liberar la cámara del escáner:', error)
        })
      }

      const audioContext = audioContextRef.current
      if (audioContext && audioContext.state !== 'closed') {
        audioContext.close().catch((error) => {
          console.error('No se pudo cerrar el contexto de audio:', error)
        })
      }
    }
  }, [])

  useEffect(() => {
    function handleOnline() {
      setIsOnline(true)
      setValidationError((current) => current === OFFLINE_MESSAGE ? '' : current)
    }

    function handleOffline() {
      setIsOnline(false)
      setValidationError(OFFLINE_MESSAGE)
      void stopScanner()
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [stopScanner])

  const processCode = useCallback(async (value) => {
    const now = Date.now()
    if (scanLockRef.current || now - lastScanAtRef.current < COOLDOWN_MS) {
      return false
    }

    if (!navigator.onLine) {
      setValidationError(OFFLINE_MESSAGE)
      return false
    }

    scanLockRef.current = true
    lastScanAtRef.current = now
    setValidationError('')
    setValidationResult(null)
    setIsValidating(true)

    try {
      const result = await checkInTicket(value, eventId)
      if (!mountedRef.current) {
        return
      }

      setValidationResult(result)
      if (result.result === 'ok') {
        setSessionCheckInCount((count) => count + 1)
      }
      if (feedbackOptionsRef.current.vibrationEnabled && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(result.result === 'ok' ? [100, 50, 100] : 250)
        } catch (feedbackError) {
          setSoundMessage(`No se pudo activar la vibración: ${feedbackError.message}`)
        }
      }
      if (feedbackOptionsRef.current.soundEnabled) {
        try {
          playTone(audioContextRef.current, result.result === 'ok')
        } catch (feedbackError) {
          setSoundMessage(`No se pudo reproducir el sonido: ${feedbackError.message}`)
        }
      }
      return true
    } catch (error) {
      if (mountedRef.current) {
        setValidationError(navigator.onLine ? error.message : OFFLINE_MESSAGE)
      }
      return false
    } finally {
      if (mountedRef.current) {
        setIsValidating(false)
        setIsCoolingDown(true)
        cooldownRef.current = window.setTimeout(() => {
          scanLockRef.current = false
          cooldownRef.current = null
          setIsCoolingDown(false)
        }, COOLDOWN_MS)
      } else {
        scanLockRef.current = false
        cooldownRef.current = null
      }
    }
  }, [eventId])

  async function handleStartScanner() {
    if (!navigator.onLine) {
      setValidationError(OFFLINE_MESSAGE)
      return
    }

    setCameraMessage('')
    setCameraStatus('requesting')
    let scanner
    try {
      scanner = createQrScanner(SCANNER_ELEMENT_ID, (decodedText) => {
        void processCode(decodedText)
      })
      scannerRef.current = scanner
      await scanner.start()
      if (scannerRef.current === scanner && mountedRef.current) {
        setCameraStatus('granted')
        setCameraMessage('')
        setIsScannerActive(true)
      }
    } catch (error) {
      if (scannerRef.current === scanner) {
        scannerRef.current = null
      }
      if (mountedRef.current) {
        setCameraStatus(error.code === 'permission-denied' ? 'denied' : 'unavailable')
        setCameraMessage(error.message)
        setIsScannerActive(false)
      }
    }
  }

  async function handleManualSubmit(submitEvent) {
    submitEvent.preventDefault()
    if (!isOnline || isValidating || isCoolingDown) {
      if (!isOnline) {
        setValidationError(OFFLINE_MESSAGE)
      }
      return
    }

    const wasProcessed = await processCode(manualCode)
    if (wasProcessed) {
      setManualCode('')
    }
  }

  async function handleSoundChange(changeEvent) {
    const isEnabled = changeEvent.target.checked
    setSoundMessage('')
    if (!isEnabled) {
      setSoundEnabled(false)
      return
    }

    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext
    if (!AudioContextConstructor) {
      setSoundMessage('El sonido no está disponible en este navegador.')
      return
    }

    try {
      const audioContext = audioContextRef.current || new AudioContextConstructor()
      audioContextRef.current = audioContext
      await audioContext.resume()
      setSoundEnabled(true)
    } catch (error) {
      setSoundMessage(`No se pudo activar el sonido: ${error.message}`)
    }
  }

  const resultPresentation = validationResult
    ? RESULT_PRESENTATION[validationResult.result]
    : null

  return (
    <section className="staff-scanner page-section" aria-labelledby="staff-scanner-title">
      <title>{event?.title ? `Escáner · ${event.title}` : 'Escáner QR · EventFlow'}</title>
      <Link className="staff-scanner__back" to="/staff">
        <span aria-hidden="true">←</span> Mis eventos asignados
      </Link>

      {!isOnline && (
        <Alert variant="warning" title="Validación sin conexión">
          {OFFLINE_MESSAGE}
        </Alert>
      )}
      {isStale && event && <StaleDataAlert message={errorMessage} />}

      {isLoading && !event && <LoadingState label="Cargando evento asignado" lines={3} />}
      {errorMessage && !event && (
        <ErrorState message={errorMessage} onRetry={refresh} retrying={isLoading} />
      )}
      {!event && !isLoading && !errorMessage && (
        <EmptyState
          title="Evento no disponible"
          description="Este evento no está asignado a tu cuenta de staff."
          actionLabel="Volver a mis eventos"
          onAction={() => navigate('/staff')}
        />
      )}

      {event && (
        <>
          <header className="staff-scanner__event-header">
            <p className="staff-scanner__eyebrow">VALIDACIÓN DE ENTRADAS</p>
            <h1 id="staff-scanner-title">{event.title}</h1>
            <p>{event.location}</p>
            <p className="staff-scanner__date">{formatDateTimeEsCo(event.starts_at)}</p>
            <div className="staff-scanner__counter" aria-live="polite">
              <span className="staff-scanner__counter-number">{sessionCheckInCount}</span>
              <span>ingresos registrados en esta sesión</span>
            </div>
          </header>

          <section className="staff-scanner__camera-card" aria-labelledby="camera-heading">
            <div className="staff-scanner__section-heading">
              <div>
                <p className="staff-scanner__eyebrow">CÁMARA</p>
                <h2 id="camera-heading">Escanea una entrada</h2>
              </div>
              <span className={`staff-scanner__camera-status staff-scanner__camera-status--${cameraStatus}`}>
                <span aria-hidden="true" />
                {CAMERA_STATUS_LABELS[cameraStatus]}
              </span>
            </div>

            {cameraMessage && (
              <Alert
                variant={cameraStatus === 'denied' || cameraStatus === 'unavailable' ? 'warning' : 'info'}
                title={cameraStatus === 'denied' ? 'Permiso denegado' : undefined}
              >
                {cameraMessage}
              </Alert>
            )}

            <div
              className={`staff-scanner__reader${isScannerActive ? ' staff-scanner__reader--active' : ''}`}
              id={SCANNER_ELEMENT_ID}
              aria-label="Vista de la cámara para leer el código QR"
            />

            <div className="staff-scanner__camera-actions">
              <Button
                onClick={isScannerActive ? stopScanner : handleStartScanner}
                disabled={!isOnline || isLoading || cameraStatus === 'requesting'}
              >
                {isScannerActive ? 'Detener cámara' : 'Activar cámara'}
              </Button>
              {!isOnline && (
                <span className="staff-scanner__camera-hint">
                  La cámara se detiene mientras no haya conexión.
                </span>
              )}
            </div>

            <div className="staff-scanner__feedback-options" role="group" aria-label="Opciones de confirmación">
              <label>
                <input
                  type="checkbox"
                  checked={vibrationEnabled}
                  onChange={(changeEvent) => setVibrationEnabled(changeEvent.target.checked)}
                  disabled={!('vibrate' in navigator)}
                />
                Vibración
              </label>
              <label>
                <input type="checkbox" checked={soundEnabled} onChange={handleSoundChange} />
                Sonido
              </label>
            </div>
            {soundMessage && <p className="staff-scanner__option-message" role="status">{soundMessage}</p>}
          </section>

          <section className="staff-scanner__manual-card" aria-labelledby="manual-heading">
            <div>
              <p className="staff-scanner__eyebrow">ALTERNATIVA MANUAL</p>
              <h2 id="manual-heading">Escribe o pega el código</h2>
              <p>Úsalo si la cámara no está disponible o no puede leer el QR.</p>
            </div>
            <form className="staff-scanner__manual-form" onSubmit={handleManualSubmit}>
              <FormField
                label="Código de la entrada"
                name="ticketCode"
                value={manualCode}
                onChange={(changeEvent) => setManualCode(changeEvent.target.value)}
                placeholder="Pega aquí el código QR"
                autoComplete="off"
                spellCheck="false"
                hint="El código se encuentra impreso debajo del QR de la entrada digital."
              />
              <Button
                type="submit"
                disabled={!isOnline || isValidating || isCoolingDown || !manualCode.trim()}
                loading={isValidating}
              >
                Validar entrada
              </Button>
            </form>
          </section>

          {validationError && (
            <Alert variant="error" title="No se pudo validar la entrada">
              {validationError}
            </Alert>
          )}

          {resultPresentation && (
            <section
              className={`staff-scan-result ${resultPresentation.className}`}
              aria-live="assertive"
              aria-atomic="true"
            >
              <span className="staff-scan-result__icon" aria-hidden="true">
                {resultPresentation.icon}
              </span>
              <div className="staff-scan-result__copy">
                <h2>{resultPresentation.title}</h2>
                {validationResult.attendee_name && (
                  <p className="staff-scan-result__attendee">
                    Asistente: <strong>{validationResult.attendee_name}</strong>
                  </p>
                )}
                {resultPresentation.timeLabel && validationResult.checked_in_at && (
                  <p className="staff-scan-result__time">
                    {resultPresentation.timeLabel}:{' '}
                    <strong>{formatDateTimeEsCo(validationResult.checked_in_at)}</strong>
                  </p>
                )}
              </div>
            </section>
          )}
        </>
      )}
    </section>
  )
}

export default StaffScannerPage
