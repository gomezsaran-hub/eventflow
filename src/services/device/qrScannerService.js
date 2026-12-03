import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'

function createScannerError(code, message) {
  const error = new Error(message)
  error.code = code
  return error
}

function getCameraAvailability() {
  if (!window.isSecureContext) {
    return {
      available: false,
      message: 'La cámara solo funciona en HTTPS o en localhost.',
    }
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    return {
      available: false,
      message: 'Este navegador o dispositivo no permite acceder a la cámara.',
    }
  }

  return { available: true, message: '' }
}

function getStartError(error) {
  const name = error?.name || ''
  const message = typeof error === 'string' ? error : error?.message || ''
  const normalizedMessage = message.toLowerCase()

  if (
    name === 'NotAllowedError'
    || name === 'PermissionDeniedError'
    || normalizedMessage.includes('permission denied')
    || normalizedMessage.includes('notallowederror')
    || normalizedMessage.includes('user denied')
  ) {
    return createScannerError(
      'permission-denied',
      'Permiso de cámara denegado. Habilítalo en la configuración del navegador.',
    )
  }

  if (
    name === 'NotFoundError'
    || name === 'NotReadableError'
    || normalizedMessage.includes('no camera')
    || normalizedMessage.includes('camera not found')
  ) {
    return createScannerError(
      'camera-unavailable',
      'No hay una cámara disponible. Puedes escribir o pegar el código de la entrada.',
    )
  }

  return createScannerError(
    'camera-unavailable',
    `No se pudo iniciar la cámara. ${message || 'Puedes validar la entrada manualmente.'}`,
  )
}

export function getQrScannerAvailability() {
  return getCameraAvailability()
}

export function createQrScanner(elementId, onScan) {
  const availability = getCameraAvailability()
  if (!availability.available) {
    throw createScannerError('camera-unavailable', availability.message)
  }

  const scanner = new Html5Qrcode(elementId, {
    formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
    verbose: false,
  })
  let startTask
  let isCleared = false

  function clearScanner() {
    if (!isCleared) {
      scanner.clear()
      isCleared = true
    }
  }

  return {
    async start() {
      startTask = scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          aspectRatio: 1,
          qrbox: (viewfinderWidth, viewfinderHeight) => {
            const size = Math.floor(Math.min(viewfinderWidth, viewfinderHeight) * 0.72)
            return { width: size, height: size }
          },
        },
        onScan,
        () => {},
      )

      try {
        await startTask
      } catch (error) {
        let cleanupError
        try {
          if (scanner.isScanning) {
            await scanner.stop()
          }
          clearScanner()
        } catch (caughtCleanupError) {
          cleanupError = caughtCleanupError
        }

        const scannerError = getStartError(error)
        if (cleanupError) {
          throw createScannerError(
            scannerError.code,
            `${scannerError.message} Además, no se pudo liberar la cámara: ${cleanupError.message}`,
          )
        }
        throw scannerError
      }
    },

    async stop() {
      if (startTask) {
        try {
          await startTask
        } catch {
          // start() already reports the startup error and attempts to clean up.
        }
      }

      if (scanner.isScanning) {
        await scanner.stop()
      }
      clearScanner()
    },
  }
}
